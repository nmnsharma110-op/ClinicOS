# ClinicOS Engineering Automation

This repository uses GitHub Actions as its first automation layer.

## Current automated checks

- `.github/workflows/clinicOS-checks.yml`: unit tests, TypeScript checks and production build.
- `.github/workflows/clinicOS-smoke.yml`: HTTP-level smoke test against the deployed app after successful CI, or manually via Actions > ClinicOS deployment smoke test.

## Safe operating rules

- Work only on `codex/clinicOS-audit-and-integration` until a human approves a merge.
- Use a dedicated non-production ClinicOS test organisation and dummy patient data for browser tests.
- Never use real patient records as test fixtures.
- Never put Supabase service-role keys, database passwords, user sessions or provider API keys in source files, issue descriptions, logs or chat.
- Do not run destructive database operations automatically.
- Do not auto-merge or deploy unreviewed database migrations to production.
- Every bug fix must include a regression test where practical.
- A green build is not proof that a user workflow works.

## Next automation prerequisites

The following are deliberately not simulated or hard-coded:

1. A dedicated test account in a test organisation, with credentials stored as GitHub Actions secrets.
2. A staging deployment URL separate from production.
3. Browser E2E tests using Playwright, with screenshots, traces and videos uploaded on failure.
4. A protected AI coding-agent workflow. It should create a branch/PR, run tests, and request review; it must not merge to `main`.
5. A secure mechanism for applying approved Supabase migrations to the test project first.

## Manual deployment smoke test

Open GitHub Actions, select **ClinicOS deployment smoke test**, choose **Run workflow**, and provide the deployment URL. The workflow checks that the app returns a successful HTTP response and HTML document. This is an availability check only; it does not log in or test authenticated workflows.
