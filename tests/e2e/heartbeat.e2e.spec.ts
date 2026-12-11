import { expect, test, type APIRequestContext } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'

const runner = '/api/payload-jobs/run'

const cronSecret = () => {
  const secret = process.env.CRON_SECRET
  if (!secret) throw new Error('Set CRON_SECRET in .env to run the heartbeat tests.')
  return secret
}

/** Completed heartbeat runs, as the signed-in Editor sees them through the API. */
const heartbeatRuns = async (request: APIRequestContext) => {
  const response = await request.get('/api/payload-jobs', {
    params: {
      'where[taskSlug][equals]': 'heartbeat',
      'where[completedAt][exists]': 'true',
      limit: '0',
    },
  })
  expect(response.ok()).toBe(true)
  return (await response.json()).totalDocs as number
}

test('the job runner refuses a request without the cron secret', async ({ request }) => {
  const response = await request.get(runner)

  expect(response.status()).toBe(401)
})

test('the job runner refuses a wrong cron secret', async ({ request }) => {
  const response = await request.get(runner, {
    headers: { authorization: 'Bearer not-the-secret' },
  })

  expect(response.status()).toBe(401)
})

test('the job runner refuses the signed-in Editor without the cron secret', async ({ page }) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)

  const response = await page.request.get(runner)

  expect(response.status()).toBe(401)
})

test('calling the job runner with the cron secret records a heartbeat run the Editor can see', async ({
  page,
  request,
}) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
  const before = await heartbeatRuns(page.request)

  const response = await request.get(runner, {
    headers: { authorization: `Bearer ${cronSecret()}` },
  })

  expect(response.status()).toBe(200)
  expect(await heartbeatRuns(page.request)).toBe(before + 1)

  await page.goto('/admin/collections/payload-jobs')
  await expect(page.getByRole('heading', { name: 'Job Runs' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'heartbeat' }).first()).toBeVisible()
})
