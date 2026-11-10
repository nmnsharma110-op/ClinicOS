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
