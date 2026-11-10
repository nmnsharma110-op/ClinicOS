import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const baseUrl = process.env.CLINICOS_BASE_URL || 'https://clinicos-9b98.onrender.com';
const stagingUrl = process.env.CLINICOS_STAGING_URL;
const stagingEmail = process.env.CLINICOS_STAGING_TEST_EMAIL;
const stagingPassword = process.env.CLINICOS_STAGING_TEST_PASSWORD;
const productionEmail = process.env.CLINICOS_TEST_EMAIL;
const productionPassword = process.env.CLINICOS_TEST_PASSWORD;
const isDedicatedStagingTarget = Boolean(
  stagingUrl && new URL(baseUrl).origin === new URL(stagingUrl).origin
);
const isProductionReadOnlyTarget = new URL(baseUrl).origin === 'https://clinicos-9b98.onrender.com';

async function signIn(
  page: Page,
  loginEmail = isDedicatedStagingTarget ? stagingEmail : productionEmail,
  loginPassword = isDedicatedStagingTarget ? stagingPassword : productionPassword
) {
  test.skip(!loginEmail || !loginPassword, 'Authenticated browser tests require the corresponding test-account secrets.');

  const emailInput = page.getByLabel(/Work email/i);
  const passwordInput = page.getByLabel(/Password/i);

  // Record safe auth/session diagnostics only. Never log tokens, emails, patient data,
  // request headers or response bodies.
  let signedInUserId: string | undefined;
  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/token') && response.request().method() === 'POST') {
      const payload = await response.json().catch(() => null);
      signedInUserId = typeof payload?.user?.id === 'string' ? payload.user.id : undefined;
    }
    if (!response.url().includes('/rest/v1/organisation_members')) return;
    const status = response.status();
    const payload = await response.json().catch(() => null);
    const rowCount = Array.isArray(payload) ? payload.length : 'non-array';
    const errorCode = payload && typeof payload === 'object' && !Array.isArray(payload)
      ? String(payload.code || payload.error || 'none').slice(0, 80)
      : 'none';
    console.log(`[ClinicOS E2E] organisation_members status=${status} rows=${rowCount} error=${errorCode}`);
  });
  page.on('request', async (request) => {
    if (!request.url().includes('/rest/v1/organisation_members')) return;
    const headers = await request.allHeaders();
    const bearer = headers.authorization?.replace(/^Bearer\\s+/i, '');
    let jwtSubPresent = false;
    let jwtMatchesSignIn = false;
    if (bearer) {
      try {
        const payload = JSON.parse(Buffer.from(bearer.split('.')[1], 'base64url').toString('utf8'));
        jwtSubPresent = typeof payload.sub === 'string' && payload.sub.length > 0;
        jwtMatchesSignIn = Boolean(signedInUserId && payload.sub === signedInUserId);
      } catch {
        // The token is deliberately never printed or retained.
      }
    }
    console.log(`[ClinicOS E2E] membership request bearer=${Boolean(bearer)} jwt_sub_present=${jwtSubPresent} jwt_matches_signin=${jwtMatchesSignIn}`);
  });
  page.on('requestfailed', (request) => {
    if (request.url().includes('/rest/v1/organisation_members')) {
      console.log(`[ClinicOS E2E] organisation_members request failed: ${request.failure()?.errorText || 'unknown'}`);
    }
  });

  try {
    await page.goto('/');
    await emailInput.fill(loginEmail!);
    await passwordInput.fill(loginPassword!);
    await page.getByRole('button', { name: 'Sign in to ClinicOS', exact: true }).click();

    const workspace = page.getByRole('button', { name: 'Clinical Records', exact: true });
    const loginAlert = page.getByRole('alert');
    const accessError = page.getByRole('heading', { name: 'Could not verify clinic access', exact: true });
    const clinicSetup = page.getByRole('heading', { name: 'Create your clinic', exact: true });
    const clinicPicker = page.getByRole('heading', { name: 'Choose your clinic', exact: true });
    const keySetup = page.getByRole('heading', { name: 'Connect ClinicOS to Supabase', exact: true });

    await expect.poll(async () => (
      await workspace.count() > 0 ||
      await loginAlert.count() > 0 ||
      await accessError.count() > 0 ||
      await clinicSetup.count() > 0 ||
      await clinicPicker.count() > 0 ||
      await keySetup.count() > 0
    ), { timeout: 45_000 }).toBe(true);

    if (await loginAlert.count()) {
      throw new Error(`ClinicOS sign-in/workspace error: ${(await loginAlert.first().innerText()).slice(0, 500)}`);
    }
    if (await accessError.count()) {
      const detail = await accessError.locator('..').innerText().catch(() => 'No access error detail rendered.');
      throw new Error(`Authentication succeeded but clinic membership lookup failed: ${detail.slice(0, 700)}`);
    }
    if (await clinicSetup.count()) {
      throw new Error('Authentication succeeded, but this user has no clinic membership. The test requires an existing clinic member.');
    }
    if (await clinicPicker.count()) {
      throw new Error('Authentication succeeded, but this user has multiple clinic memberships and the test has no selected workspace.');
    }
    if (await keySetup.count()) {
      throw new Error('ClinicOS did not initialize its Supabase client. Check the deployed public publishable key configuration.');
    }

    await expect(workspace).toBeVisible();
  } finally {
    // Keep test credentials out of Playwright's failure snapshots and reports.
    await emailInput.fill('').catch(() => undefined);
    await passwordInput.fill('').catch(() => undefined);
  }
}

test.describe('Authenticated ClinicOS workflows', () => {
  const hasStagingCredentials = isDedicatedStagingTarget && Boolean(stagingEmail && stagingPassword);
  const hasProductionReadOnlyCredentials = isProductionReadOnlyTarget && Boolean(productionEmail && productionPassword);
  test.skip(
    !hasStagingCredentials && !hasProductionReadOnlyCredentials,
    'Read-only authenticated workflows require either the dedicated staging account or the existing production test account.'
  );

  test.beforeEach(async ({ page }) => {
    await signIn(
      page,
      isDedicatedStagingTarget ? stagingEmail : productionEmail,
      isDedicatedStagingTarget ? stagingPassword : productionPassword
    );
  });

  test('test account reaches the clinic workspace', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Patients', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Appointments', exact: true })).toBeVisible();
  });

  test('appointments calendar opens and switches views', async ({ page }) => {
    await page.getByRole('button', { name: 'Appointments', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Appointment Management & Calendar/i })).toBeVisible();
    await page.getByRole('button', { name: 'Week View', exact: true }).click();
    await page.getByRole('button', { name: 'Month View', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Day View (Chairs)', exact: true })).toBeVisible();
  });

  test('AI Workforce command centre opens without executing agent actions', async ({ page }) => {
    await page.getByRole('button', { name: 'AI Workforce', exact: true }).click();
    await expect(page.getByRole('heading', { name: /AI Workforce Command Centre/i })).toBeVisible();
    await expect(page.getByText(/Agents are configuration-only and default to paused/i)).toBeVisible();
  });

  test('odontogram supports tooth selection, condition editing and surface selection', async ({ page }) => {
    await page.getByRole('button', { name: 'Clinical Records', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Clinical Records & Odontogram Charting/i })).toBeVisible();

    await page.getByRole('button', { name: 'Tooth 17 (FDI 17)', exact: true }).click();
    await expect(page.getByText('Selected: Tooth #17', { exact: false })).toBeVisible();

    const condition = page.getByText('Diagnostic Condition', { exact: true }).locator('..').locator('select');
    await condition.selectOption('decay');
    const buccal = page.getByRole('button', { name: 'buccal', exact: true });
    await buccal.click();
    await expect(buccal).toHaveAttribute('aria-pressed', 'true');

    // This production-safe test deliberately does not click Update Chart.
  });

});

test.describe('Staging-only persistence workflows', () => {
  const patientId = process.env.CLINICOS_E2E_TEST_PATIENT_ID;
  test.skip(
    process.env.CLINICOS_E2E_ALLOW_MUTATIONS !== 'true' ||
    !patientId ||
    !stagingUrl ||
    !stagingEmail ||
    !stagingPassword ||
    new URL(baseUrl).origin !== new URL(stagingUrl).origin,
    'Saving chart changes is enabled only with staging credentials, a dedicated staging URL and an explicitly designated synthetic test patient.'
  );

  test.beforeEach(async ({ page }) => {
    await signIn(page, stagingEmail, stagingPassword);
  });

  test('staging odontogram changes persist after reload', async ({ page }) => {


    await page.getByRole('button', { name: 'Clinical Records', exact: true }).click();
    const patientSelect = page.locator('select').filter({ has: page.locator(`option[value="${patientId}"]`) });
    await patientSelect.selectOption(patientId!);
    await page.getByRole('button', { name: 'Tooth 16 (FDI 16)', exact: true }).click();

    const condition = page.getByText('Diagnostic Condition', { exact: true }).locator('..').locator('select');
    await condition.selectOption('decay');
    const buccal = page.getByRole('button', { name: 'buccal', exact: true });
    if (await buccal.getAttribute('aria-pressed') !== 'true') await buccal.click();

    const runMarker = `ClinicOS staging E2E ${new Date().toISOString()}`;
    await page.getByPlaceholder(/Clinical notes/i).fill(runMarker);
    await page.getByRole('button', { name: 'Update Chart', exact: true }).click();
    await expect(page.getByText('Dental Chart Updated', { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Clinical Records', exact: true })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Clinical Records', exact: true }).click();
    const reloadedPatientSelect = page.locator('select').filter({ has: page.locator(`option[value="${patientId}"]`) });
    await reloadedPatientSelect.selectOption(patientId!);
    await page.getByRole('button', { name: 'Tooth 16 (FDI 16)', exact: true }).click();
    await expect(page.getByText('DECAY', { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder(/Clinical notes/i)).toHaveValue(runMarker);
  });
});
