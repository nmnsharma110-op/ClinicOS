#!/usr/bin/env bash
set -euo pipefail

: "${GEMINI_API_KEY:?GEMINI_API_KEY secret is required}"
: "${REPO:?}"
: "${BASE_BRANCH:?}"
: "${FAILED_SHA:?}"
: "${RUN_ID:?}"

gh run view "$RUN_ID" --repo "$REPO" --log-failed > /tmp/failed-logs.txt || true
python - <<'PY'
from pathlib import Path
p=Path('/tmp/failed-logs.txt')
s=p.read_text(errors='replace') if p.exists() else ''
p.write_text(s[-45000:])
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
P=$?
set -e
if [ "$T" -eq 0 ] && [ "$L" -eq 0 ] && [ "$B" -eq 0 ] && [ "$P" -eq 0 ]; then
  echo "Failure could not be reproduced; no patch required."
  exit 0
fi

python - <<'PY'
import json, os, subprocess, urllib.request
from pathlib import Path
logs=Path('/tmp/failed-logs.txt').read_text(errors='replace')
baseline=Path('/tmp/baseline.txt').read_text(errors='replace')[-25000:]
diff=subprocess.run(['git','diff','HEAD~1..HEAD','--','src','e2e','tests'],capture_output=True,text=True).stdout[-18000:]
prompt=f"""Repair the ClinicOS React/TypeScript application. Return ONLY a unified git diff patch or exactly NO_SAFE_PATCH.
Rules: only src/, e2e/, tests/ files; never workflows, package files, migrations, RLS, auth/security, secrets, deployment config; never weaken/delete/skip/mock tests; no PHI; smallest safe fix. Patch must apply with git apply.
Original failed run logs:
{logs}
Reproduced baseline:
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
if git diff --quiet; then echo "No patch changes."; exit 1; fi
BRANCH="ai-repair/ci-$RUN_ID"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git switch -c "$BRANCH"
git add -- src e2e tests
git commit -m "fix: Gemini-assisted browser CI repair $RUN_ID"
git push origin "$BRANCH"
gh pr create --repo "$REPO" --base "$BASE_BRANCH" --head "$BRANCH" --draft --title "Gemini repair for CI run $RUN_ID" --body "Constrained AI repair generated from CI logs. Unit tests, type-check, build and browser tests passed after patch. Review before merge. No production deployment or data changes. Failed commit: $FAILED_SHA"
