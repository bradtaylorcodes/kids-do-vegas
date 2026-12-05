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

test('the Editor can create an Area, and its slug is generated from the name', async ({ page }) => {
  const name = `Test Area ${Date.now()}`
  await page.goto('/admin/collections/areas/create')
  await page.fill('#field-name', name)
  await save(page)

  await expect(page).toHaveURL(/\/admin\/collections\/areas\/\d+/)
  await expect(page.locator('#field-slug')).toHaveValue(/^test-area-\d+$/)

  await page.goto('/admin/collections/areas')
  await expect(page.getByRole('link', { name })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Henderson' })).toBeVisible()
})

test('the Editor can create a Category and name it in English and Spanish', async ({ page }) => {
  const stamp = Date.now()
  await page.goto('/admin/collections/categories/create')
  await page.fill('#field-name', `Test Category ${stamp}`)
  await save(page)
  await expect(page).toHaveURL(/\/admin\/collections\/categories\/\d+/)
  const editUrl = new URL(page.url())
  await expect(page.locator('#field-slug')).toHaveValue(`test-category-${stamp}`)

  editUrl.searchParams.set('locale', 'es')
  await page.goto(editUrl.toString())
  await page.fill('#field-name', `Categoría de prueba ${stamp}`)
  await save(page)

  editUrl.searchParams.set('locale', 'en')
  await page.goto(editUrl.toString())
  await expect(page.locator('#field-name')).toHaveValue(`Test Category ${stamp}`)
  await expect(page.locator('#field-slug')).toHaveValue(`test-category-${stamp}`)

  editUrl.searchParams.set('locale', 'es')
  await page.goto(editUrl.toString())
  await expect(page.locator('#field-name')).toHaveValue(`Categoría de prueba ${stamp}`)
})
