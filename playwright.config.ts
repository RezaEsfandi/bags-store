import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  // LILA relies on its development-only catalog, console OTP and demo gateway.
  // Select it explicitly; production verification uses the generic fixture.
  projects: process.env.E2E_SUITE === 'lila'
    ? [{ name: 'lila-development', testMatch: /lila(?:-.*)?\.spec\.ts/ }]
    : [{ name: 'production', testIgnore: /lila(?:-.*)?\.spec\.ts/ }],
  timeout: 30_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
})
