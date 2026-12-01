import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;

/**
 * E2E tests run against the BUILT artifact (dist/deadparallax.min.js), served by
 * scripts/serve-test.mjs together with the fixtures. Run `pnpm build:lib` first.
 *
 * WebKit is the engine behind Safari, but automation of it is not a guarantee
 * of identical behaviour in every Safari release — see README for the manual
 * Safari / iOS checklist.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node scripts/serve-test.mjs',
    url: `http://localhost:${PORT}/dist/deadparallax.min.js`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
});
