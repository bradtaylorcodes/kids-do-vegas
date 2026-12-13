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

const save = async (page: Page) => {
  await page.click('#action-save')
  await expect(page.getByText(/successfully/i).first()).toBeVisible()
}

test('the Editor can create a Problem Report and change its status', async ({ page }) => {
  const message = `The pool is closed ${Date.now()}`
  await page.goto('/admin/collections/problem-reports/create')
  await choose(page, page.locator('#field-resource'), 'pavilion', 'Pavilion Center Pool Open Swim')
  await choose(page, page.locator('#field-reason'), 'closed', 'Closed')
  await page.fill('#field-message', message)
  await page.fill('#field-email', 'parent@example.com')
  await expect(page.locator('#field-status')).toContainText('Open')
  await save(page)
  await expect(page).toHaveURL(/\/admin\/collections\/problem-reports\/\d+/)

  await choose(page, page.locator('#field-status'), 'resolved', 'Resolved')
  await save(page)
  await page.reload()
  await expect(page.locator('#field-status')).toContainText('Resolved')
  await expect(page.locator('#field-resource')).toContainText('Pavilion Center Pool Open Swim')

  await page.goto('/admin/collections/problem-reports')
  const row = page.getByRole('row').filter({ hasText: message })
  await expect(row).toContainText('Resolved')
})

test('the Editor can link a Problem Report to an Event', async ({ page }) => {
  await page.goto('/admin/collections/problem-reports/create')
  await choose(page, page.locator('#field-event'), 'lego', 'Family Lego Club')
  await choose(page, page.locator('#field-reason'), 'wrong', 'Wrong time')
  await page.fill('#field-message', 'It starts at 4pm now.')
  await save(page)

  await page.reload()
  await expect(page.locator('#field-event')).toContainText('Family Lego Club')
})

test('a Problem Report needs exactly one Listing', async ({ page }) => {
  await page.goto('/admin/collections/problem-reports/create')
  await choose(page, page.locator('#field-reason'), 'other', 'Other')
  await page.fill('#field-message', 'About nothing.')
  await page.click('#action-save')

  await expect(
    page.getByText('Choose the Resource or Event this report is about.').first(),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/collections\/problem-reports\/create/)
})

test('the sample Problem Reports are listed for the Editor', async ({ page }) => {
  await page.goto('/admin/collections/problem-reports')
  await expect(
    page.getByRole('link', { name: 'The pool is closed for maintenance until next month.' }),
  ).toBeVisible()
})
