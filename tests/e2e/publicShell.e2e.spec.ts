import { expect, test, type Page } from '@playwright/test'

const nav = (page: Page) => page.getByRole('navigation', { name: /main|principal/i })

test.describe('Bilingual public shell', () => {
  test('the home page renders in English at the root', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1, name: 'Kids Do Vegas' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Resources' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Events' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Areas' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toContainText('Las Vegas Valley')
  })

  test('the home page renders in Spanish under /es', async ({ page }) => {
    await page.goto('/es')

    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await expect(page.getByRole('heading', { level: 1, name: 'Kids Do Vegas' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Recursos' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Eventos' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Áreas' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toContainText('Valle de Las Vegas')
  })

  test('Spanish pages use translated path segments', async ({ page }) => {
    for (const [path, heading] of [
      ['/es/recursos', 'Recursos'],
      ['/es/eventos', 'Eventos'],
      ['/es/areas', 'Áreas'],
    ]) {
      const response = await page.goto(path)

      expect(response?.status(), path).toBe(200)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    }
  })

  test('the navigation links to each section in the page language', async ({ page }) => {
    await page.goto('/es')
    await nav(page).getByRole('link', { name: 'Eventos' }).click()

    await expect(page).toHaveURL(/\/es\/eventos$/)

    await page.goto('/')
    await nav(page).getByRole('link', { name: 'Events' }).click()

    await expect(page).toHaveURL(/\/events$/)
  })

  test('the language switch moves to the same page in the other language', async ({ page }) => {
    await page.goto('/resources')
    await page.getByRole('link', { name: 'Español' }).click()

    await expect(page).toHaveURL(/\/es\/recursos$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Recursos' })).toBeVisible()

    await page.getByRole('link', { name: 'English' }).click()

    await expect(page).toHaveURL(/\/resources$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Resources' })).toBeVisible()

    await page.goto('/')
    await page.getByRole('link', { name: 'Español' }).click()

    await expect(page).toHaveURL(/\/es$/)
  })

  test('hreflang links pair the English and Spanish pages', async ({ page }) => {
    for (const path of ['/areas', '/es/areas']) {
      await page.goto(path)

      const hreflang = (lang: string) =>
        page.locator(`head link[rel="alternate"][hreflang="${lang}"]`)

      await expect(hreflang('en')).toHaveAttribute('href', /^https?:\/\/[^/]+\/areas$/)
      await expect(hreflang('es')).toHaveAttribute('href', /^https?:\/\/[^/]+\/es\/areas$/)
      await expect(hreflang('x-default')).toHaveAttribute('href', /^https?:\/\/[^/]+\/areas$/)
    }

    await page.goto('/es/eventos')

    await expect(page.locator('head link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      /\/events$/,
    )
  })

  test('responses carry noindex until launch', async ({ request }) => {
    for (const path of ['/', '/es', '/es/recursos', '/admin/login']) {
      const response = await request.get(path)

      expect(response.headers()['x-robots-tag'], path).toContain('noindex')
    }
  })

  test('public pages set no cookies', async ({ page, context }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Español' }).click()
    await expect(page).toHaveURL(/\/es$/)
    await nav(page).getByRole('link', { name: 'Recursos' }).click()
    await expect(page).toHaveURL(/\/es\/recursos$/)

    expect(await context.cookies()).toEqual([])
  })
})
