import { expect, test, type Locator, type Page } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'

// A browser outside Las Vegas, to show times are still entered in Las Vegas time.
test.use({ timezoneId: 'America/New_York' })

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

/** Types a date and time into a date field's picker. */
const enterTime = async (page: Page, field: string, value: string) => {
  await page.fill(`#field-${field} .react-datepicker__input-container input`, value)
  await page.keyboard.press('Escape')
}

test('the Editor can create an Event at a parent Resource’s Location', async ({ page }) => {
  const title = `Test Event ${Date.now()}`
  // The admin remembers the last locale used, so ask for English explicitly.
  await page.goto('/admin/collections/events/create?locale=en')
  await page.fill('#field-title', title)
  await page.fill('#field-description', 'A test Event.')
  await page.fill('#field-ageRange__min', '0')
  await page.fill('#field-ageRange__max', '5')
  await choose(page, page.locator('#field-costTier'), 'free', 'Free')
  // 11pm in Las Vegas, when it is already the next day in New York.
  await enterTime(page, 'startsAt', '12/03/2026 11:00 PM')
  await enterTime(page, 'endsAt', '12/03/2026 11:30 PM')
  await choose(
    page,
    page.locator('#field-parentResource'),
    'library cards',
    'Library Cards and Homework Help',
  )
  await choose(page, page.locator('#field-location'), 'summerlin', 'Summerlin Library')

  await expect(page.locator('#field-kind')).toContainText('Special')
  await page.click('#action-save')
  await expect(page.getByText('Status: Published')).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/collections\/events\/\d+/)

  await expect(page.locator('#field-slug')).toHaveValue(/^test-event-\d+-2026-12-03$/)
  await expect(
    page.locator('#field-startsAt .react-datepicker__input-container input'),
  ).toHaveValue('Dec 3, 2026 11:00 PM')
  await expect(page.locator('#field-valleyWide')).not.toBeChecked()

  await page.goto('/admin/collections/events')
  await expect(page.getByRole('link', { name: title })).toBeVisible()
})
