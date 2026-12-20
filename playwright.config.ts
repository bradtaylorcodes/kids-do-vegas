import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

const port = Number(process.env.PORT ?? 3000)
const baseURL = `http://localhost:${port}`

/**
 * End-to-end tests run against the app loaded with `pnpm seed`. `pnpm test:e2e` seeds
 * before running Playwright, because Playwright starts webServer before globalSetup.
 * Locally they reuse `pnpm dev` if it's running; in CI they run against the production build.
 */
export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One worker everywhere: tests sign in as the same Editor, and parallel sign-ins
  // on the dev server leave some tests stuck on the login page.
  workers: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
  webServer: {
    command: process.env.CI ? 'pnpm start' : 'pnpm dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // CI runs these against a production build: never let it send real email, nor call the
    // Anthropic API (the fake Translator stands in).
    // Analytics loads with a placeholder key; the analytics tests answer its events
    // themselves. CI builds with the same values, since public pages render at build time.
    env: {
      EMAIL_CAPTURE: '1',
      FAKE_TRANSLATOR: '1',
      ENABLE_ANALYTICS: '1',
      NEXT_PUBLIC_POSTHOG_KEY: 'phc_e2e_placeholder',
    },
  },
})
