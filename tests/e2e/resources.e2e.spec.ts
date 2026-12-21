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

test('the Editor can create a Resource as a draft, then publish it', async ({ page }) => {
  const title = `Test Resource ${Date.now()}`
  // The admin remembers the last locale used, so ask for English explicitly.
  await page.goto('/admin/collections/listings/create?locale=en')
  await choose(page, page.locator('#field-kind'), 'place', 'Place')
  await page.fill('#field-title', title)
  await page.fill('#field-description', 'A test Resource.')
  await page.click('#action-save-draft')
  await expect(page).toHaveURL(/\/admin\/collections\/listings\/\d+/)
  await expect(page.getByText('Status: Draft')).toBeVisible()

  await page.fill('#field-ageRange__min', '3')
  await page.fill('#field-ageRange__max', '12')
  await page.getByLabel('Oldest age unit').selectOption('months')
  await expect(page.locator('#field-ageRange__max')).toHaveValue('155')
  await page.fill('#field-ageRange__max', '152')
  await choose(page, page.locator('#field-costTier'), 'paid', 'Paid')
  await choose(page, page.locator('#field-categories'), 'parks', 'Parks & Playgrounds')
  await choose(page, page.locator('#field-locations'), 'cornerstone', 'Cornerstone Park')
  await page.click('#action-save')
  await expect(page.getByText('Status: Published')).toBeVisible()

  await expect(page.locator('#field-slug')).toHaveValue(/^test-resource-\d+$/)
  await expect(page.locator('#field-valleyWide')).not.toBeChecked()

  await page.goto('/admin/collections/listings')
  await expect(page.getByRole('link', { name: title })).toBeVisible()
})

test('a Resource cannot be published without a Category', async ({ page }) => {
  await page.goto('/admin/collections/listings/create?locale=en')
  await choose(page, page.locator('#field-kind'), 'service', 'Service')
  await page.fill('#field-title', 'No Category')
  await page.fill('#field-ageRange__min', '0')
  await page.fill('#field-ageRange__max', '18')
  await choose(page, page.locator('#field-costTier'), 'free', 'Free')
  await page.click('#action-save')

  await expect(page.locator('.field-type.relationship.error')).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/collections\/listings\/create/)
})

test('changing kind leaves incompatible details visible until cleared', async ({ page }) => {
  await page.goto('/admin/collections/listings/create?locale=en')
  const kind = page.locator('#field-kind')
  await choose(page, kind, 'place', 'Place')
  const hours = page.locator('#field-hours')
  await hours.fill('Daily')
  await choose(page, kind, 'service', 'Service')
  await expect(hours).toHaveValue('Daily')
  await hours.clear()
  await expect(hours).toBeHidden()
  const schedule = page.locator('#field-schedule')
  await schedule.fill('Every Saturday')
  await choose(page, kind, 'place', 'Place')
  await expect(schedule).toHaveValue('Every Saturday')
  await schedule.clear()
  await expect(schedule).toBeHidden()
})
