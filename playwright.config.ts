import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 4180);
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 2,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, viewport: { width: 390, height: 844 }, acceptDownloads: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 390, height: 844 } } },
  ],
  webServer: { command: `node scripts/serve.mjs ${PORT} ${process.env.E2E_DIST || 'dist'}`, url: `http://localhost:${PORT}`, reuseExistingServer: !process.env.CI },
});
