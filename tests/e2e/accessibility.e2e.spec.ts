import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { findOne } from '../helpers/records'

for (const locale of ['en', 'es']) {
  test(`public pages pass axe in ${locale}`, async ({ page, request }) => {
    test.setTimeout(60000)
    const { slug } = await findOne(request, 'listings', 'title', 'Teen Open Mic Night')
    const paths =
      locale === 'en'
        ? [
            '/',
            '/things-to-do',
            '/search?q=swimming',
            '/resources',
            '/areas',
            '/areas/henderson',
            '/areas/day-trips',
            '/about',
            '/categories/libraries',
            '/events',
            '/services/library-cards-and-homework-help',
            '/places/cornerstone-park',
            '/places/green-valley-library',
            `/events/${slug}`,
          ]
        : [
            '/es',
            '/es/que-hacer',
            '/es/buscar?q=natación',
            '/es/recursos',
            '/es/areas',
            '/es/areas/henderson',
            '/es/areas/day-trips',
            '/es/acerca-de',
            '/es/categorias/libraries',
            '/es/eventos',
            '/es/servicios/nevada-211',
            '/es/lugares/cornerstone-park',
            '/es/lugares/green-valley-library',
            `/es/eventos/${slug}`,
          ]
    const missing = locale === 'en' ? '/unknown/page' : '/es/desconocida'
    for (const path of [...paths, missing]) {
      await test.step(path, async () => {
        const response = await page.goto(path)
        expect(response?.status()).toBe(path === missing ? 404 : 200)
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        if (path === missing) {
          await expect(page.locator('main img')).toHaveJSProperty('complete', true)
          await page.locator('main img').evaluate((img: HTMLImageElement) => img.decode())
          await expect(page.getByRole('heading', { level: 1 })).toContainText(
            locale === 'en' ? 'We lost the trail' : 'Perdimos el camino',
          )
          await expect(
            page.getByRole('main').getByRole('link', { name: locale === 'en' ? 'Areas' : 'Áreas' }),
          ).toHaveAttribute('href', locale === 'en' ? '/areas' : '/es/areas')
        }
        if (path.endsWith('/libraries')) {
          await page.locator('summary.age-trigger').click()
          await page.locator('input[value=baby]').check()
          await page.locator('input[value=teen]').check()
        }
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(violations).toEqual([])
      })
    }
  })
}
