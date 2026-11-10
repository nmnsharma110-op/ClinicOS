import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const email = process.env.CLINICOS_TEST_EMAIL;
const password = process.env.CLINICOS_TEST_PASSWORD;

async function signIn(page: Page, loginEmail = email, loginPassword = password) {
  test.skip(!loginEmail || !loginPassword, 'Authenticated browser tests require the corresponding test-account secrets.');

  const emailInput = page.getByLabel(/Work email/i);
  const passwordInput = page.getByLabel(/Password/i);

  try {
    await page.goto('/');
    await emailInput.fill(loginEmail!);
    await passwordInput.fill(loginPassword!);
    // The tab is also named "Sign in". Target the actual submit button.
    await page.getByRole('button', { name: 'Sign in to ClinicOS', exact: true }).click();

    await expect.poll(async () => {
      const workspace = await page.getByRole('button', { name: 'Clinical Records', exact: true }).count();
      const alert = await page.getByRole('alert').count();
      const setup = await page.getByRole('heading', { name: 'Create your clinic', exact: true }).count();
      return workspace > 0 || alert > 0 || setup > 0;
    }, { timeout: 30_000 }).toBe(true);

    const alert = page.getByRole('alert');
    if (await alert.count()) {
      throw new Error(`ClinicOS rejected the test account: ${await alert.innerText()}`);
    }

    await expect(page.getByRole('button', { name: 'Clinical Records', exact: true })).toBeVisible();
  } finally {
    // Keep test credentials out of Playwright's failure snapshots and reports.
    await emailInput.fill('').catch(() => undefined);
    await passwordInput.fill('').catch(() => undefined);
  }
}

test.describe('Authenticated ClinicOS workflows', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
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
  const baseUrl = process.env.CLINICOS_BASE_URL || 'https://clinicos-9b98.onrender.com';
  const stagingUrl = process.env.CLINICOS_STAGING_URL;
  const patientId = process.env.CLINICOS_E2E_TEST_PATIENT_ID;
  const stagingEmail = process.env.CLINICOS_STAGING_TEST_EMAIL;
  const stagingPassword = process.env.CLINICOS_STAGING_TEST_PASSWORD;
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
