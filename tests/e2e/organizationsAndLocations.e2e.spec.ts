import { expect, test, type Page } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'

const save = async (page: Page) => {
  await page.click('#action-save')
  await expect(page.getByText(/successfully/i).first()).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
})

test('the Editor can create an Organization with a Spanish description', async ({ page }) => {
  const name = `Test Organization ${Date.now()}`
  // The admin remembers the last locale used, so ask for English explicitly.
  await page.goto('/admin/collections/organizations/create?locale=en')
  await page.fill('#field-name', name)
  await page.fill('#field-website', 'https://example.org')
  await page.fill('#field-phone', '702-555-0199')
  await page.fill('#field-description', 'A test organization.')
  await save(page)
  await expect(page).toHaveURL(/\/admin\/collections\/organizations\/\d+/)
  await expect(page.locator('#field-description')).toHaveValue('A test organization.')
  const editUrl = new URL(page.url())

  editUrl.searchParams.set('locale', 'es')
  await page.goto(editUrl.toString())
  await expect(page.locator('#field-name')).toHaveValue(name)
  await page.fill('#field-description', 'Una organización de prueba.')
  await save(page)

  editUrl.searchParams.set('locale', 'en')
  await page.goto(editUrl.toString())
  await expect(page.locator('#field-description')).toHaveValue('A test organization.')

  await page.goto('/admin/collections/organizations')
  await expect(page.getByRole('link', { name })).toBeVisible()
})

test('the Editor can create a Location, searching for its Area', async ({ page }) => {
  const name = `Test Location ${Date.now()}`
  await page.goto('/admin/collections/locations/create')
  await page.fill('#field-name', name)
  await page.fill('#field-address', '1401 E Flamingo Rd, Las Vegas, NV 89119')

  const areaPicker = page.locator('#field-area')
  await areaPicker.click()
  await page.keyboard.type('hend')
  await expect(areaPicker.getByRole('option')).toHaveText(['Henderson'])
  await areaPicker.getByRole('option', { name: 'Henderson' }).click()
  await save(page)

  await expect(page).toHaveURL(/\/admin\/collections\/locations\/\d+/)
  await expect(page.locator('#field-directions')).toHaveValue(
    'https://www.google.com/maps/dir/?api=1&destination=1401%20E%20Flamingo%20Rd%2C%20Las%20Vegas%2C%20NV%2089119',
  )

  await page.goto('/admin/collections/locations')
  await expect(page.getByRole('link', { name })).toBeVisible()
})

test('a Location cannot be saved without an Area', async ({ page }) => {
  await page.goto('/admin/collections/locations/create')
  await page.fill('#field-name', 'Nowhere')
  await page.fill('#field-address', '1 Nowhere Rd, Las Vegas, NV 89101')
  await page.click('#action-save')

  await expect(page.locator('.field-type.relationship.error')).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/collections\/locations\/create/)
})
