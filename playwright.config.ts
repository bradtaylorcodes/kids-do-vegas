import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

import { detectWorktree, refuseUninitialisedWorktree } from './src/worktree/worktree'

const worktree = detectWorktree()
const refusal = refuseUninitialisedWorktree(worktree, process.env)
if (refusal) throw new Error(refusal)

const port = Number(process.env.PORT ?? 3000)
const baseURL = `http://localhost:${port}`

/**
 * End-to-end tests run against the app loaded with `pnpm seed`. `pnpm test:e2e` seeds
 * before running Playwright, because Playwright starts webServer before globalSetup.
 * In the main checkout they reuse `pnpm dev` if it's running; in a linked git worktree they
 * always start their own on the worktree's PORT, so they never test another agent's server.
 * In CI they run against the production build.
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
    reuseExistingServer: !process.env.CI && !worktree.linked,
    timeout: 180_000,
    // CI runs these against a production build: never let it send real email.
    env: { EMAIL_CAPTURE: '1' },
  },
})
