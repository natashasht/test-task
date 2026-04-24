import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  forbidOnly: !!process.env.CI,
  retries: 1,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    {
      name: 'ui',
      testDir: './tests/ui',
      // Booking.com rate-limits aggressive clients — keep UI serial.
      fullyParallel: false,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://www.booking.com',
        headless: true,
        viewport: { width: 1440, height: 900 },
        locale: 'en-US',
        timezoneId: 'America/New_York',
        launchOptions: {
          slowMo: process.env.SLOW_MO ? parseInt(process.env.SLOW_MO) : 0,
          args: ['--disable-blink-features=AutomationControlled'],
        },
      },
    },
    {
      name: 'api',
      testDir: './tests/api',
      // Independent HTTP calls — safe to parallelize.
      fullyParallel: true,
      use: {
        baseURL: 'https://api.restful-api.dev',
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      },
    },
  ],
});
