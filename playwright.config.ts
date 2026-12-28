import { defineConfig, devices } from '@playwright/test';

const externalBaseUrl = process.env.E2E_BASE_URL;
const localBaseUrl = 'http://127.0.0.1:4173';
const baseURL = externalBaseUrl || localBaseUrl;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'msedge' },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 5'], channel: 'msedge' },
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: 'node e2e/serve.js',
        url: localBaseUrl,
        reuseExistingServer: true,
        timeout: 120000,
      },
});
