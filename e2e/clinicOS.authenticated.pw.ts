import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const baseUrl = process.env.CLINICOS_BASE_URL || 'https://clinicos-9b98.onrender.com';
const stagingUrl = process.env.CLINICOS_STAGING_URL;
const stagingEmail = process.env.CLINICOS_STAGING_TEST_EMAIL;
const stagingPassword = process.env.CLINICOS_STAGING_TEST_PASSWORD;
const productionEmail = process.env.CLINICOS_TEST_EMAIL;
const productionPassword = process.env.CLINICOS_TEST_PASSWORD;
const isDedicatedStagingTarget = Boolean(stagingUrl && new URL(baseUrl).origin === new URL(stagingUrl).origin);
const isProductionReadOnlyTarget = new URL(baseUrl).origin === 'https://clinicos-9b98.onrender.com';

async function signIn(page: Page) {
  const loginEmail = isDedicatedStagingTarget ? stagingEmail : productionEmail;
  const loginPassword = isDedicatedStagingTarget ? stagingPassword : productionPassword;
  test.skip(!loginEmail || !loginPassword, 'Authenticated browser tests require the corresponding test-account secrets.');

  const emailInput = page.getByLabel(/Work email/i);
  const passwordInput = page.getByLabel(/Password/i);
  await page.goto('/');
  await emailInput.fill(loginEmail!);
  await passwordInput.fill(loginPassword!);
  await page.getByRole('button', { name: 'Sign in to ClinicOS', exact: true }).click();

  const workspace = page.getByRole('button', { name: 'Overview', exact: true });
  const loginAlert = page.getByRole('alert');
  const accessError = page.getByRole('heading', { name: 'Could not verify clinic access', exact: true });
  const clinicSetup = page.getByRole('heading', { name: 'Create your clinic', exact: true });
  const clinicPicker = page.getByRole('heading', { name: 'Choose your clinic', exact: true });
  const keySetup = page.getByRole('heading', { name: 'Connect ClinicOS to Supabase', exact: true });

  await expect.poll(async () => (
    await workspace.count() > 0 || await loginAlert.count() > 0 ||
    await accessError.count() > 0 || await clinicSetup.count() > 0 ||
    await clinicPicker.count() > 0 || await keySetup.count() > 0
  ), { timeout: 45_000 }).toBe(true);

  if (await loginAlert.count()) throw new Error(`ClinicOS sign-in error: ${(await loginAlert.first().innerText()).slice(0, 400)}`);
  if (await accessError.count()) throw new Error('Authentication succeeded but clinic access could not be verified.');
  if (await clinicSetup.count()) throw new Error('The test account has no clinic membership.');
  if (await clinicPicker.count()) throw new Error('The test account has multiple clinic memberships and no selected workspace.');
  if (await keySetup.count()) throw new Error('ClinicOS Supabase client is not configured.');
  await expect(workspace).toBeVisible();
}

test.describe('ClinicOS AI workforce foundation', () => {
  const hasStagingCredentials = isDedicatedStagingTarget && Boolean(stagingEmail && stagingPassword);
  const hasProductionReadOnlyCredentials = isProductionReadOnlyTarget && Boolean(productionEmail && productionPassword);
  test.skip(!hasStagingCredentials && !hasProductionReadOnlyCredentials, 'Read-only authenticated tests require the dedicated staging account or production read-only test account.');

  test.beforeEach(async ({ page }) => signIn(page));

  test('workspace exposes only the AI workforce navigation', async ({ page }) => {
    for (const label of ['Overview', 'Assistant', 'AI agents', 'Tasks & approvals', 'Automations', 'Integrations', 'Performance', 'Settings']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
    for (const legacyLabel of ['Patients', 'Appointments', 'Clinical Records', 'Billing & Ledger']) {
      await expect(page.getByRole('button', { name: legacyLabel, exact: true })).toHaveCount(0);
    }
  });

  test('overview explains the integration-first product', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Your AI workforce, at a glance/i })).toBeVisible();
    await expect(page.getByText(/PMS not connected/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Connect software/i })).toBeVisible();
  });

  test('agent catalogue shows the recall agent first and other agents as planned', async ({ page }) => {
    await page.getByRole('button', { name: 'AI agents', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Patient Recall Agent', exact: true })).toBeVisible();
    await expect(page.getByText('Open Dental integration required')).toBeVisible();
  });

  test('assistant clearly indicates that execution is not yet connected', async ({ page }) => {
    await page.getByRole('button', { name: 'Assistant', exact: true }).click();
    await expect(page.getByRole('heading', { name: /What should your AI workforce handle/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Runtime not connected', exact: true })).toBeDisabled();
  });

  test('integrations page identifies Open Dental as the first connector', async ({ page }) => {
    await page.getByRole('button', { name: 'Integrations', exact: true }).click();
    await expect(page.getByText('Open Dental', { exact: true })).toBeVisible();
    await expect(page.getByText('Not connected', { exact: true })).toBeVisible();
  });

  test('approval queue is empty and does not imply actions have executed', async ({ page }) => {
    await page.getByRole('button', { name: 'Tasks & approvals', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'No pending approvals', exact: true })).toBeVisible();
    await expect(page.getByText(/agent execution runtime has not been connected/i)).toBeVisible();
  });
});
