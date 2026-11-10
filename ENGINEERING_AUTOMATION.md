# ClinicOS Engineering Automation

GitHub Actions is the first automation layer for ClinicOS. All code changes remain on the development branch until a human approves a pull request.

## Automated checks

- `.github/workflows/clinicOS-checks.yml`: unit tests, TypeScript checks and production build.
- `.github/workflows/clinicOS-smoke.yml`: HTTP-level availability check.
- `.github/workflows/clinicOS-browser-tests.yml`: public smoke checks plus authenticated Playwright workflows for workspace access, appointments, AI Workforce and odontogram editing.
- `.github/scripts/gemini-repair.sh`: on a failed development-branch browser run, reruns checks with the authenticated test account, sends redacted diagnostics to Gemini, validates a narrowly scoped patch, reruns all checks and opens a draft PR. It never commits a generated patch directly to the development or production branch.
- `.github/workflows/clinicOS-staging-deploy.yml`: manually gated Render staging deployment followed by the authenticated browser suite.

## Required GitHub Actions secrets

| Secret | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini-assisted repair |
| `CLINICOS_TEST_EMAIL` / `CLINICOS_TEST_PASSWORD` | Read-only authenticated browser account for the existing deployed environment |
| `CLINICOS_STAGING_URL` | Dedicated staging deployment URL |
| `CLINICOS_STAGING_SUPABASE_PROJECT_REF` | Must identify a Supabase project different from production |
| `CLINICOS_STAGING_TEST_EMAIL` / `CLINICOS_STAGING_TEST_PASSWORD` | Separate staging-only browser account |
| `RENDER_STAGING_DEPLOY_HOOK` | Render deploy hook for the staging service only |
| `CLINICOS_E2E_ALLOW_MUTATIONS` | Must be the literal string `true` to enable staging write tests |
| `CLINICOS_E2E_TEST_PATIENT_ID` | Synthetic patient reserved exclusively for staging persistence tests |

The staging deploy workflow refuses the production Render URL and production Supabase project ref. It also requires separate staging test credentials. The staging write test is skipped unless the target origin exactly matches `CLINICOS_STAGING_URL`, the explicit mutation flag is enabled, and a dedicated synthetic patient ID is configured. Do not point staging secrets at production or use a real patient as a fixture.

## Safe operating rules

- Work only on `codex/clinicOS-audit-and-integration` until a human approves a merge.
- Keep production (`main`) isolated. No automatic merge, production deployment or destructive database operation.
- Never use real patient records as test fixtures.
- Never put Supabase service-role keys, database passwords, user sessions or provider API keys in source files, issue descriptions, logs or chat.
- Browser traces, screenshots and videos are disabled because they can capture patient data and authentication values. Test credentials are cleared from the page before failure snapshots are generated.
- Gemini receives redacted local test diagnostics. Its patch is restricted to `src/`, `e2e/` and `tests/`; workflow files, auth/security logic, migrations, RLS policies, secrets and deployment configuration are out of bounds.
- A generated repair must pass unit tests, TypeScript checks, production build and browser tests before a draft PR is opened.
- The original failing CI run remains failed until the proposed fix is reviewed and a fresh run passes.
- A green build is not proof that a user workflow works.

## Staging deployment

1. Create a separate Render web service for the staging environment. It must use a separate Supabase project or isolated test organisation with synthetic data.
2. Add the staging secrets listed above in GitHub repository Settings → Secrets and variables → Actions.
3. Create a dedicated synthetic patient in the staging clinic and store only its ID in `CLINICOS_E2E_TEST_PATIENT_ID`.
4. Set `CLINICOS_E2E_ALLOW_MUTATIONS` to `true` only after verifying the staging URL and test patient are isolated from production.
5. In GitHub Actions, select **ClinicOS staging deploy**, choose the development branch, select **deploy**, and run the workflow. It calls only the staging deploy hook, waits for HTTP 200, dispatches the browser workflow against the staging URL and waits for that run to finish.

The staging workflow refuses the known production URL. It is manual-only and does not run on every push.

## Current limits

GitHub repository secrets are not readable or writable through this automation connection. The repository workflows are prepared, but the staging Render service, deploy hook, staging Supabase project, dedicated staging account and synthetic patient must be provisioned and configured by an authorized repository administrator before staging deployment and persistence tests can run.

The existing deployed environment is used only for read-only authenticated browser coverage. No live odontogram save test is run against it.
