import { test, expect } from '@playwright/test';

test('deployed ClinicOS responds and serves the application', async ({ page }) => {
  const response = await page.goto('/');
  expect(response, 'ClinicOS should return an HTTP response').not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.locator('body')).toContainText(/ClinicOS|clinic/i);
});

test('sign-in screen exposes accessible email and password fields', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Welcome to ClinicOS/i })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel(/Work email/i)).toBeVisible();
  await expect(page.getByLabel(/Password/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in to ClinicOS', exact: true })).toBeVisible();
});

test('test account can sign in and reach the clinic workspace', async ({ page }) => {
  const email = process.env.CLINICOS_TEST_EMAIL;
  const password = process.env.CLINICOS_TEST_PASSWORD;
  test.skip(!email || !password, 'Set CLINICOS_TEST_EMAIL and CLINICOS_TEST_PASSWORD GitHub secrets to enable authenticated E2E tests.');

  await page.goto('/');
  await page.getByLabel(/Work email/i).fill(email!);
  await page.getByLabel(/Password/i).fill(password!);
  await page.getByRole('button', { name: /^Sign in$/i }).click();

  await expect(page.getByText(/Loading your secure workspace/i)).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Sign in to ClinicOS', exact: true })).toHaveCount(0);
  await expect(page.locator('body')).toContainText(/Dashboard|Patients|Appointments/i, { timeout: 30_000 });
});
