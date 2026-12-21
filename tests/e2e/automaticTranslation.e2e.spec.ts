import { expect, test, type Locator, type Page } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'

/**
 * Runs with the fake Translator, which puts "[es] " before each English field: Playwright's
 * web server sets FAKE_TRANSLATOR=1, so nothing calls the Anthropic API.
 */

/** Types into a select or relationship picker and chooses the one matching option. */
const choose = async (page: Page, picker: Locator, search: string, option: string) => {
  await picker.click()
  await page.keyboard.type(search)
  await picker.getByRole('option', { name: option }).click()
}

test('publishing a Place shows it automatically translated on its Spanish page', async ({
  page,
}) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
  const stamp = Date.now()
  const title = `Translated Park ${stamp}`

  await page.goto('/admin/collections/listings/create?locale=en')
  await choose(page, page.locator('#field-kind'), 'place', 'Place')
  await choose(page, page.locator('#field-locations'), 'cornerstone', 'Cornerstone Park')
  await page.fill('#field-title', title)
  await page.fill('#field-description', 'A shady park with a splash pad.')
  await page.fill('#field-ageRange__min', '0')
  await page.getByLabel('Oldest age unit').selectOption('months')
  await page.fill('#field-ageRange__max', '18')
  await choose(page, page.locator('#field-costTier'), 'free', 'Free')
  await choose(page, page.locator('#field-categories'), 'parks', 'Parks & Playgrounds')
  await page.click('#action-save')
  await expect(page.getByText('Status: Published')).toBeVisible()
  const id = page.url().match(/\/listings\/(\d+)/)?.[1]
  expect(id).toBeDefined()

  try {
    const spanishPage = `/es/lugares/translated-park-${stamp}`
    const main = page.getByRole('main')
    await expect(async () => {
      await page.goto(spanishPage)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(`[es] ${title}`, {
        timeout: 1000,
      })
    }, 'The Spanish page never showed the translation. If `pnpm test:e2e` reused your `pnpm dev`, stop it or start it with FAKE_TRANSLATOR=1 (AGENTS.md).').toPass(
      { timeout: 15_000 },
    )
    await expect(main).toContainText('[es] A shady park with a splash pad.')
    await expect(main).toContainText('Nacimiento a 18 meses')
    await expect(
      main.getByRole('heading', { level: 1 }).locator('..').getByText('Traducido automáticamente'),
    ).toBeVisible()

    await page.goto(`/admin/collections/listings/${id}?locale=en`)
    await expect(page.locator('#field-translationStatus')).toContainText('Automatic')
  } finally {
    await page.request.delete(`/api/listings/${id}`)
  }
})
