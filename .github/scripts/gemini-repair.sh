#!/usr/bin/env bash
set -euo pipefail

: "${GEMINI_API_KEY:?GEMINI_API_KEY secret is required}"
: "${REPO:?}"
: "${BASE_BRANCH:?}"
: "${FAILED_SHA:?}"
: "${RUN_ID:?}"
: "${CLINICOS_TEST_EMAIL:?Authenticated repair requires CLINICOS_TEST_EMAIL}"
: "${CLINICOS_TEST_PASSWORD:?Authenticated repair requires CLINICOS_TEST_PASSWORD}"
export CLINICOS_BASE_URL="${CLINICOS_BASE_URL:-https://clinicos-9b98.onrender.com}"

# The current workflow run is still executing, so GitHub's run-log endpoint is
# not yet available. Use local Playwright diagnostics and redact credentials.
python - <<'PY'
import os
from pathlib import Path

secrets = [os.environ.get("CLINICOS_TEST_EMAIL", ""), os.environ.get("CLINICOS_TEST_PASSWORD", "")]
parts = []
for path in sorted(Path("test-results").rglob("*.md")) if Path("test-results").exists() else []:
    parts.append(f"## {path.name}\n{path.read_text(errors='replace')}")
content = "\n\n".join(parts) or "No local markdown diagnostics were produced."
for secret in secrets:
    if secret:
        content = content.replace(secret, "[REDACTED]")
Path("/tmp/failed-logs.txt").write_text(content[-45000:])
PY

bun install --frozen-lockfile
npm install --no-save --legacy-peer-deps @playwright/test
npx playwright install --with-deps chromium

set +e
bun run test >/tmp/baseline.txt 2>&1
T=$?
bun run lint >>/tmp/baseline.txt 2>&1
L=$?
bun run build >>/tmp/baseline.txt 2>&1
B=$?
npx playwright test >>/tmp/baseline.txt 2>&1
P1=$?
npx playwright test >>/tmp/baseline.txt 2>&1
P2=$?
set -e

python - <<'PY'
import os
from pathlib import Path
p=Path("/tmp/baseline.txt")
content=p.read_text(errors="replace")
for key in ("CLINICOS_TEST_EMAIL", "CLINICOS_TEST_PASSWORD"):
    secret=os.environ.get(key, "")
    if secret:
        content=content.replace(secret, "[REDACTED]")
p.write_text(content[-30000:])
PY

if [ "$T" -eq 0 ] && [ "$L" -eq 0 ] && [ "$B" -eq 0 ] && [ "$P1" -eq 0 ] && [ "$P2" -eq 0 ]; then
  echo "The original browser failure did not reproduce in two authenticated reruns. No code patch was generated; original CI run remains failed for review."
  echo "outcome=flaky" >> "${GITHUB_OUTPUT:-/dev/null}"
  exit 0
fi

python - <<'PY'
import json, os, subprocess, urllib.request
from pathlib import Path
logs=Path('/tmp/failed-logs.txt').read_text(errors='replace')
baseline=Path('/tmp/baseline.txt').read_text(errors='replace')[-25000:]
diff=subprocess.run(['git','show','--format=','--unified=3',os.environ['FAILED_SHA'],'--','src','e2e','tests'],capture_output=True,text=True).stdout[-18000:]
prompt=f"""Repair the ClinicOS React/TypeScript application. Return ONLY a unified git diff patch or exactly NO_SAFE_PATCH.
Rules: only src/, e2e/, tests/ files; never workflows, package files, migrations, RLS, auth/security, secrets, deployment config; never weaken/delete/skip/mock tests; no PHI; smallest safe fix. Patch must apply with git apply.
Original failed-run diagnostics (credentials redacted):
{logs}
Reproduced baseline (credentials redacted):
{baseline}
Recent source diff:
{diff}
"""
payload={"systemInstruction":{"parts":[{"text":"Senior software engineer. Output only a unified diff or NO_SAFE_PATCH."}]},"contents":[{"role":"user","parts":[{"text":prompt}]}],"generationConfig":{"temperature":0.1,"maxOutputTokens":12000}}
req=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",data=json.dumps(payload).encode(),headers={"x-goog-api-key":os.environ["GEMINI_API_KEY"],"Content-Type":"application/json"})
with urllib.request.urlopen(req,timeout=180) as r: data=json.load(r)
parts=data.get("candidates",[{}])[0].get("content",{}).get("parts",[])
patch="\n".join(x.get("text","") for x in parts if x.get("text")).strip()
if patch.startswith("```"): patch=patch.split("\n",1)[1].rsplit("```",1)[0].strip()
if not patch or patch=="NO_SAFE_PATCH": raise SystemExit("Gemini did not produce a safe patch.")
headers=[x for x in patch.splitlines() if x.startswith(("--- a/","+++ b/"))]
if not headers or any(not x[6:].startswith(("src/","e2e/","tests/")) for x in headers):
    raise SystemExit("Rejected patch outside allowed source/test directories.")
Path("/tmp/repair.patch").write_text(patch+"\n")
PY

git apply --check /tmp/repair.patch
git apply /tmp/repair.patch
bun run test
bun run lint
bun run build
npx playwright test

if git diff --quiet; then echo "No patch changes after validation."; exit 1; fi
BRANCH="ai-repair/ci-$RUN_ID"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git switch -c "$BRANCH"
git add -- src e2e tests
git commit -m "fix: Gemini-assisted browser CI repair $RUN_ID"
git push origin "$BRANCH"
gh pr create --repo "$REPO" --base "$BASE_BRANCH" --head "$BRANCH" --draft --title "Gemini repair for CI run $RUN_ID" --body "Constrained AI repair generated from redacted CI diagnostics. Unit tests, type-check, build and browser tests passed after patch. Review before merge. No production deployment or data changes. Failed commit: $FAILED_SHA"
echo "outcome=draft_pr_created" >> "${GITHUB_OUTPUT:-/dev/null}"
