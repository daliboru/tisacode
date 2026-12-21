import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4318'
export default defineConfig({
  testDir: './tests/ui',
  timeout: 45_000,
  expect: { timeout: 8000 },
  workers: 2,
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    viewport: { width: 1440, height: 960 },
  },
  webServer: {
    command: 'pnpm start --hostname 127.0.0.1 --port 4318',
    url: baseURL,
    reuseExistingServer: false,
    env: {
      GUIDE_LIVE_ENABLED: 'false',
      OPENAI_API_KEY: '',
      DEEPSEEK_API_KEY: '',
      GUIDE_DAILY_TURNS: '0',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
})
