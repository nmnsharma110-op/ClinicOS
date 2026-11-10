import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.CLINICOS_BASE_URL || 'https://clinicos-9b98.onrender.com',
    // Clinic records and authentication values are sensitive. Do not persist browser
    // traces, screenshots or videos in CI artifacts.
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});
