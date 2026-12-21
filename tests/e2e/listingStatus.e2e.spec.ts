import { expect, test, type Locator, type Page } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'

test.beforeEach(async ({ page }) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
})

/** Types into a select or relationship picker and chooses the one matching option. */
const choose = async (page: Page, picker: Locator, search: string, option: string) => {
  await picker.click()
  await page.keyboard.type(search)
  await picker.getByRole('option', { name: option }).click()
}

/** Today in Las Vegas, the way the admin shows Last Verified, like "Dec 3, 2026". */
const today = () =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

const lastVerified = (page: Page) => page.locator('#field-lastVerified input')

test('a new Resource is verified today, and the Editor can mark it verified again', async ({
  page,
}) => {
  const title = `Verified Park ${Date.now()}`
  await page.goto('/admin/collections/listings/create?locale=en')
  await expect(page.getByRole('button', { name: 'Mark verified today' })).toHaveCount(0)
  await choose(page, page.locator('#field-kind'), 'service', 'Service')
  await page.fill('#field-title', title)
  await page.fill('#field-ageRange__min', '0')
  await page.fill('#field-ageRange__max', '18')
  await choose(page, page.locator('#field-costTier'), 'free', 'Free')
  await choose(page, page.locator('#field-categories'), 'parks', 'Parks & Playgrounds')
  await page.click('#action-save')
  await expect(page.getByText('Status: Published')).toBeVisible()

  await expect(lastVerified(page)).toHaveValue(today())
  await expect(lastVerified(page)).toBeDisabled()

  // A fresh edit session, as when the Editor opens a Listing to check it. By now publishing
  // has translated it.
  await page.reload()
  await expect(page.locator('#field-translationStatus')).toContainText('Automatic')
  await page.getByRole('button', { name: 'Mark verified today' }).click()
  await expect(page.getByText('Marked verified today.')).toBeVisible()
  await expect(lastVerified(page)).toHaveValue(today())

  // The action's own save doesn't count as someone else changing the Resource.
  await page.fill('#field-description', 'Checked and still open.')
  await page.waitForTimeout(1000)
  await expect(page.getByText('Document modified')).toHaveCount(0)
  await page.click('#action-save')
  await expect(page.getByText('Updated successfully.')).toBeVisible()
  await expect(page.getByText('Document modified')).toHaveCount(0)
})

test('an Event has the Mark verified today action', async ({ page }) => {
  await page.goto('/admin/collections/listings?locale=en&limit=50')
  await page.getByRole('link', { name: 'Winter Lights Walk' }).click()
  await expect(lastVerified(page)).toHaveValue(today())

  await page.getByRole('button', { name: 'Mark verified today' }).click()
  await expect(page.getByText('Marked verified today.')).toBeVisible()
})

test('the Listings lists show each Translation Status', async ({ page }) => {
  await page.goto('/admin/collections/listings?locale=en&limit=50')
  const row = (title: string) => page.getByRole('row').filter({ hasText: title })
  await expect(row('Nevada 211')).toContainText('Automatic')
  await expect(row('Free Grocery Distribution')).toContainText('Edited')
  await expect(row('Boulder City Library')).toContainText('Not translated')

  await page.goto('/admin/collections/listings?locale=en&limit=50')
  await expect(row('Winter Lights Walk')).toContainText('Automatic')
  await expect(row('Kids’ Coding Workshop (Online)')).toContainText('Not translated')
})

test('editing a Listing’s Spanish makes it Edited', async ({ page }) => {
  await page.goto('/admin/collections/listings?locale=en&limit=50')
  await page.getByRole('link', { name: 'Cornerstone Park' }).click()
  await expect(page.locator('#field-translationStatus')).toContainText('Automatic')

  await page.goto(`${page.url().split('?')[0]}?locale=es`)
  await expect(page.locator('#field-title')).toHaveValue('Parque Cornerstone')
  await page.fill('#field-title', 'El Parque Cornerstone')
  await page.click('#action-save')
  await expect(page.locator('#field-translationStatus')).toContainText('Edited')
})
