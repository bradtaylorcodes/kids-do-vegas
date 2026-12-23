import { expect, test } from '@playwright/test'

import { referenceAreas } from '../../src/seed/reference'

for (const prefix of ['', '/es']) {
  const spanish = !!prefix
  const index = prefix + '/areas'
  test(`Area links, local results and Day Trips at ${index}`, async ({ page, request }) => {
    await page.setViewportSize({ width: 320, height: 740 })
    await page.goto(index)
    for (const { slug, name } of referenceAreas) {
      await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toHaveAttribute(
        'href',
        index + '/' + slug,
      )
    }
    await page.getByRole('link', { name: 'Henderson', exact: true }).click()
    await expect(page.locator('#results')).toContainText(
      spanish ? 'Parque Cornerstone' : 'Cornerstone Park',
    )
    await expect(page.locator('#results')).not.toContainText('Nevada 211')
    await expect(
      page
        .locator('main section')
        .filter({ hasText: spanish ? 'Para todo el valle' : 'Serves the whole valley' }),
    ).toContainText('Nevada 211')
    await expect(
      page
        .locator('main section')
        .filter({ hasText: spanish ? 'Eventos especiales' : 'Special events' }),
    ).toContainText(spanish ? 'Paseo de luces de invierno' : 'Winter Lights Walk')
    await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href', /\/areas\/henderson$/)
    await expect(page.locator('link[hreflang=es]')).toHaveAttribute(
      'href',
      /\/es\/areas\/henderson$/,
    )
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await page.goto(index + '/day-trips')
    await expect(page.locator('h1')).toHaveText('Day Trips')
    const trips = spanish ? 'fuera del valle' : 'beyond the Las Vegas Valley'
    await expect(page.locator('main')).toContainText(trips)
    await expect(page.locator('meta[name=description]')).toHaveAttribute(
      'content',
      new RegExp(trips),
    )
    expect((await request.get(index + '/missing-area')).status()).toBe(404)
  })

  test(`clear filters to see paid Special Events at ${index}`, async ({ page }) => {
    await page.goto(index + '/downtown-central?free=1')
    const events = page
      .locator('main section')
      .filter({ hasText: spanish ? 'Eventos especiales' : 'Special events' })
    await expect(events).toContainText(spanish ? 'Sin resultados' : 'No matches')
    await events.getByRole('link', { name: spanish ? 'Borrar todo' : 'Clear all' }).click()
    await expect(events).toContainText(spanish ? 'Mañana sensorial' : 'Sensory-Friendly Morning')
  })

  test(`only Area-only Directory views point to ${index}`, async ({ page }) => {
    for (const path of spanish
      ? ['/es/recursos', '/es/que-hacer']
      : ['/resources', '/things-to-do']) {
      for (const [query, canonical] of [
        ['area=henderson', index + '/henderson'],
        ['area=henderson&free=1', path],
        ['area=missing-area', path],
      ]) {
        await page.goto(path + '?' + query)
        await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
          'href',
          new RegExp('^https?://[^/]+' + canonical + '$'),
        )
      }
    }
  })
}

test.describe('Area filters without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('age and cost stay on the Area page', async ({ page }) => {
    await page.goto('/areas/henderson')
    const age = page.locator('summary.age-trigger')
    await age.click()
    await page.locator('input[value=baby]').check()
    await age.click()
    await page.locator('input[name=free]').check()
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page).toHaveURL(/\/areas\/henderson\?.*age=baby.*free=1#results$/)
    await expect(page.locator('#results')).toContainText('Cornerstone Park')
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/areas\/henderson$/)
  })
})
