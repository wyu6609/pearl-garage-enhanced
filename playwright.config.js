import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4179'

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PEARL_CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium', defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command: 'npm run build -- --outDir .test-dist --emptyOutDir && npm run preview -- --outDir .test-dist --host 127.0.0.1 --port 4179 --strictPort',
    url: baseURL,
    timeout: 60_000,
  },
})
