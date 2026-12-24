import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4317'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  outputDir: 'output/playwright/test-results',
  projects: [{ name: 'mathplayground' }],
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.PW_CHANNEL,
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
