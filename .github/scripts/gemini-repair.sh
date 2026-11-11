#!/usr/bin/env bash
set -euo pipefail

: "${GEMINI_API_KEY:?GEMINI_API_KEY secret is required}"
: "${REPO:?}"
: "${BASE_BRANCH:?}"
: "${FAILED_SHA:?}"
: "${RUN_ID:?}"
: "${CLINICOS_TEST_EMAIL:?Authenticated repair requires the staging test account}"
: "${CLINICOS_TEST_PASSWORD:?Authenticated repair requires the staging test account password}"
: "${CLINICOS_STAGING_URL:?Authenticated repair requires CLINICOS_STAGING_URL}"
: "${CLINICOS_STAGING_URL:?Staging URL is required}"
export CLINICOS_BASE_URL="${CLINICOS_BASE_URL:-$CLINICOS_STAGING_URL}"
if [[ "$CLINICOS_BASE_URL" != "$CLINICOS_STAGING_URL" ]]; then echo "Refusing to run AI repair browser tests outside the dedicated staging URL."; exit 1; fi

# The current workflow run is still executing, so GitHub's run-log endpoint is
# not yet available. Use local Playwright diagnostics and redact credentials.
python - <<'PY'
import os
from pathlib import Path

secrets = [os.environ.get("CLINICOS_TEST_EMAIL", ""), os.environ.get("CLINICOS_TEST_PASSWORD", "")]
summary = Path("/tmp/clinicOS-playwright-summary.log")
content = summary.read_text(errors="replace") if summary.exists() else "No sanitized Playwright summary was produced."
for secret in secrets:
    if secret:
        content = content.replace(secret, "[REDACTED]")
Path("/tmp/failed-logs.txt").write_text(content[-45000:])
PY

if grep -qi "Invalid login credentials" /tmp/failed-logs.txt; then
  echo "The configured E2E account was rejected by Supabase. Update CLINICOS_TEST_EMAIL and CLINICOS_TEST_PASSWORD; this is a credential/configuration failure, not a code bug."
  exit 1
fi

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

if grep -qi "Invalid login credentials" /tmp/baseline.txt; then
  echo "The configured E2E account was rejected by Supabase. Update CLINICOS_TEST_EMAIL and CLINICOS_TEST_PASSWORD; no AI code repair will be attempted."
  exit 1
fi

if [ "$T" -eq 0 ] && [ "$L" -eq 0 ] && [ "$B" -eq 0 ] && [ "$P1" -eq 0 ] && [ "$P2" -eq 0 ]; then
  echo "The original browser failure did not reproduce in two authenticated reruns. No code patch was generated; original CI run remains failed for review."
  echo "outcome=flaky" >> "${GITHUB_OUTPUT:-/dev/null}"
  exit 0
fi

python - <<'PY'
import json, os, subprocess, time, urllib.error, urllib.request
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
api_url="https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"
body=json.dumps(payload).encode()
data=None
for attempt in range(5):
    req=urllib.request.Request(api_url,data=body,headers={"x-goog-api-key":os.environ["GEMINI_API_KEY"],"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req,timeout=180) as response:
            data=json.load(response)
        break
    except urllib.error.HTTPError as error:
        detail=error.read().decode("utf-8","replace")[:2000]
        retryable=error.code in (429,500,502,503,504)
        if not retryable or attempt == 4:
            raise SystemExit(f"Gemini API failed with HTTP {error.code}: {detail}")
        retry_after=error.headers.get("Retry-After")
        try:
            delay=max(2,min(90,int(retry_after))) if retry_after else min(60,5*(2**attempt))
        except ValueError:
            delay=min(60,5*(2**attempt))
        print(f"Gemini returned HTTP {error.code}; retrying in {delay}s (attempt {attempt+1}/5).")
        time.sleep(delay)
    except urllib.error.URLError as error:
        if attempt == 4:
            raise SystemExit(f"Gemini network request failed after 5 attempts: {error}")
        delay=min(60,5*(2**attempt))
        print(f"Gemini network error; retrying in {delay}s (attempt {attempt+1}/5).")
        time.sleep(delay)
parts=data.get("candidates",[{}])[0].get("content",{}).get("parts",[])
patch="\n".join(x.get("text","") for x in parts if x.get("text")).strip()
if patch.startswith("```"): patch=patch.split("\n",1)[1].rsplit("```",1)[0].strip()
if not patch or patch=="NO_SAFE_PATCH": raise SystemExit("Gemini did not produce a safe patch.")
headers=[x for x in patch.splitlines() if x.startswith(("--- a/","+++ b/"))]
paths=[line[6:] for line in headers]
blocked=("src/components/auth/","src/context/","src/lib/supabase","src/lib/auth","supabase/","server.ts")
if not paths or any(not path.startswith(("src/","e2e/")) or path.startswith(blocked) or path.startswith("tests/") or path.endswith((".test.ts",".test.tsx",".spec.ts",".spec.tsx")) for path in paths):
    raise SystemExit("Rejected patch outside allowed source/test directories or touching protected auth/data infrastructure.")
Path("/tmp/repair.patch").write_text(patch+"\n")
PY

git apply --check /tmp/repair.patch
git apply /tmp/repair.patch
bun run test
bun run lint
bun run build
npx playwright test

if git diff --quiet; then echo "No patch changes after validation."; exit 1; fi
BRANCH="ai-repair/ci-$RUN_ID-${GITHUB_RUN_ID:-manual}-${GITHUB_RUN_ATTEMPT:-1}"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git switch -c "$BRANCH"
git add -- src e2e tests
git commit -m "fix: Gemini-assisted browser CI repair $RUN_ID"
git push origin "$BRANCH"
gh pr create --repo "$REPO" --base "$BASE_BRANCH" --head "$BRANCH" --draft --title "Gemini repair for CI run $RUN_ID" --body "Constrained AI repair generated from redacted CI diagnostics. Unit tests, type-check, build and browser tests passed after patch. Review before merge. No production deployment or data changes. Failed commit: $FAILED_SHA"
echo "outcome=draft_pr_created" >> "${GITHUB_OUTPUT:-/dev/null}"
