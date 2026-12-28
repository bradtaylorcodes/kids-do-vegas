import { expect, test, type Page } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'
import { findOne } from '../helpers/records'

// The sample seed's Listings (src/seed/sample.ts). Event slugs end in a date relative to
// the day of the seed, so they are looked up by title.
const eventSlug = async (page: Page, title: string) =>
  (await findOne(page.request, 'listings', 'title', title)).slug

const heading = (page: Page) => page.getByRole('heading', { level: 1 })

test.describe('Listing pages', () => {
  test('a Place page shows its details in English', async ({ page }) => {
    const response = await page.goto('/places/discovery-childrens-museum')

    expect(response?.status()).toBe(200)
    await expect(page).toHaveTitle('Discovery Children’s Museum · Kids Do Vegas')
    await expect(heading(page)).toHaveText('Discovery Children’s Museum')
    const main = page.getByRole('main')
    await expect(main).toContainText('Three floors of hands-on exhibits for kids, downtown.')
    await expect(main).toContainText('$19.95 per person, under 1 free')
    await expect(main).toContainText('Museums & Attractions')
    await expect(main).toContainText('Discovery Children’s Museum, Downtown/Central')
  })

  test('an Event page shows when it is, in Las Vegas time, and where', async ({ page }) => {
    const slug = await eventSlug(page, 'Teen Open Mic Night')
    await page.goto(`/events/${slug}`)

    await expect(heading(page)).toHaveText('Teen Open Mic Night')
    const main = page.getByRole('main')
    // 6–8pm in Las Vegas, whatever the server's time zone.
    await expect(main).toContainText(/6:00\s*–\s*8:00\s*PM/)
    await expect(main).toContainText('Clark County Library, East')
    await expect(main).toContainText('Las Vegas-Clark County Library District')

    await page.goto(`/es/eventos/${slug}`)
    await expect(heading(page)).toHaveText('Micrófono abierto para adolescentes')
    await expect(page.getByRole('main')).toContainText(/18:00\s*–\s*20:00/)
  })

  test('a Valley-wide Event says so', async ({ page }) => {
    await page.goto(`/events/${await eventSlug(page, 'Online Family Trivia Night')}`)

    await expect(page.getByRole('main')).toContainText('Valley-wide')
  })
})

test.describe('Translation Notes', () => {
  const note = (page: Page) =>
    heading(page)
      .locator('..')
      .getByText(/^(Aún no traducido|Traducido automáticamente)$/)

  test('related Listings show their own Translation Notes', async ({ page }) => {
    await page.goto('/es/lugares/boulder-city-library')
    const event = page.getByRole('link', { name: /Toddler Storytime/ })
    await expect(event).toContainText('Aún no traducido')
    await event.click()
    await expect(heading(page)).toHaveText('Toddler Storytime')
    await expect(page.getByRole('link', { name: /Boulder City Library/ })).toContainText(
      'Aún no traducido',
    )
  })

  test('a Not translated Listing shows its English text, marked as English', async ({ page }) => {
    await page.goto('/es/lugares/green-valley-library')

    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await expect(heading(page)).toHaveText('Green Valley Library')
    await expect(heading(page)).toHaveAttribute('lang', 'en')
    await expect(note(page)).toHaveText('Aún no traducido')
    await expect(
      page.getByRole('main').getByText('A Henderson library with a big children’s room.'),
    ).toHaveAttribute('lang', 'en')
    // Site text stays Spanish.
    await expect(page.getByRole('main')).toContainText('Bibliotecas')

    await page.goto(`/es/eventos/${await eventSlug(page, 'Toddler Storytime')}`)
    await expect(heading(page)).toHaveText('Toddler Storytime')
    await expect(heading(page)).toHaveAttribute('lang', 'en')
    await expect(note(page)).toHaveText('Aún no traducido')
  })

  test('an Automatic Listing says it was automatically translated', async ({ page }) => {
    await page.goto('/es/servicios/nevada-211')

    await expect(note(page)).toHaveText('Traducido automáticamente')
    await expect(heading(page)).not.toHaveAttribute('lang', /./)

    await page.goto(`/es/eventos/${await eventSlug(page, 'Family Lego Club')}`)
    await expect(heading(page)).toHaveText('Club familiar de Lego')
    await expect(note(page)).toHaveText('Traducido automáticamente')
  })

  test('an Edited Listing has no note', async ({ page }) => {
    await page.goto('/es/lugares/discovery-childrens-museum')

    await expect(heading(page)).toHaveText('Museo Infantil Discovery')
    await expect(page.getByRole('main')).toContainText('Tres pisos de exhibiciones')
    await expect(note(page)).toHaveCount(0)
  })

  test('English pages never show a note', async ({ page }) => {
    for (const path of [
      '/places/green-valley-library',
      '/services/nevada-211',
      `/events/${await eventSlug(page, 'Family Lego Club')}`,
    ]) {
      await page.goto(path)

      await expect(heading(page), path).toBeVisible()
      await expect(page.getByRole('main'), path).not.toContainText(/translated|traducido/i)
    }
  })
})

test.describe('Listings visitors cannot see', () => {
  test('an unknown slug is not found', async ({ request }) => {
    for (const path of [
      '/places/nowhere',
      '/services/green-valley-library',
      '/es/lugares/nevada-211',
      '/resources/green-valley-library',
      '/es/recursos/nevada-211',
      '/es/lugares/nowhere',
      '/events/nowhere',
      '/es/eventos/nowhere',
    ]) {
      expect((await request.get(path)).status(), path).toBe(404)
    }
  })

  test('a Hidden Event is not found, even by the Editor', async ({ page }) => {
    await login(page, localEditor)
    await expect(page).toHaveURL(/\/admin$/)
    const { slug } = await findOne(page.request, 'listings', 'title', 'Puppet Show')

    for (const path of [`/events/${slug}`, `/es/eventos/${slug}`]) {
      expect((await page.goto(path))?.status(), path).toBe(404)
    }
  })

  test('a draft Listing is not found, even by the Editor', async ({ page }) => {
    await login(page, localEditor)
    await expect(page).toHaveURL(/\/admin$/)
    const title = `Draft Park ${Date.now()}`
    await page.goto('/admin/collections/listings/create?locale=en')
    await page.fill('#field-title', title)
    await page.click('#action-save-draft')
    await expect(page.getByText('Status: Draft')).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/collections\/listings\/\d+/)
    const id = page.url().match(/\/listings\/(\d+)/)?.[1]
    const slug = await page.locator('#field-slug').inputValue()
    expect(slug).toMatch(/^draft-park-\d+$/)

    try {
      for (const path of [`/places/${slug}`, `/es/lugares/${slug}`]) {
        expect((await page.goto(path))?.status(), path).toBe(404)
      }
    } finally {
      await page.request.delete(`/api/listings/${id}`)
    }
  })
})

test.describe('Listing pages in both languages', () => {
  test('hreflang links pair a Listing’s English and Spanish pages', async ({ page }) => {
    const slug = await eventSlug(page, 'Family Lego Club')
    for (const [path, en, es] of [
      [
        '/es/lugares/green-valley-library',
        '/places/green-valley-library',
        '/es/lugares/green-valley-library',
      ],
      ['/services/nevada-211', '/services/nevada-211', '/es/servicios/nevada-211'],
      [`/events/${slug}`, `/events/${slug}`, `/es/eventos/${slug}`],
    ]) {
      await page.goto(path)
      const hreflang = (lang: string) =>
        page.locator(`head link[rel="alternate"][hreflang="${lang}"]`)

      await expect(hreflang('en'), path).toHaveAttribute(
        'href',
        new RegExp(`^https?://[^/]+${en}$`),
      )
      await expect(hreflang('es'), path).toHaveAttribute(
        'href',
        new RegExp(`^https?://[^/]+${es}$`),
      )
      await expect(hreflang('x-default'), path).toHaveAttribute(
        'href',
        new RegExp(`^https?://[^/]+${en}$`),
      )
    }
  })

  test('the language switch stays on the same Listing', async ({ page }) => {
    await page.goto('/services/nevada-211')
    await page.getByRole('link', { name: 'Español' }).click()

    await expect(page).toHaveURL(/\/es\/servicios\/nevada-211$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')

    const slug = await eventSlug(page, 'Family Lego Club')
    await page.goto(`/es/eventos/${slug}`)
    await page.getByRole('link', { name: 'English' }).click()

    await expect(page).toHaveURL(new RegExp(`/events/${slug}$`))
    await expect(heading(page)).toHaveText('Family Lego Club')
  })
})

test('a park shows hours and a separate splash pad season', async ({ page }) => {
  await page.goto('/places/cornerstone-park')
  const main = page.getByRole('main')
  await expect(main).toContainText('Daily, 6am to 11pm')
  await expect(main).toContainText('Year-round')
  await expect(main.getByRole('listitem').filter({ hasText: 'Splash pad' })).toContainText(
    'May 1 – Sep 30',
  )
  await expect(main.getByRole('link', { name: /Parks & Playgrounds/ })).toHaveAttribute(
    'href',
    /categories\/parks-playgrounds/,
  )
  await expect(main.getByRole('link', { name: /Directions/ })).toHaveAttribute(
    'href',
    /destination=1600%20Wigwam/,
  )
  await expect(main).toContainText('Checked by our editor on')
  await page.goto('/es/lugares/cornerstone-park')
  await expect(main).toContainText('Área de chapoteo')
  await expect(main).toContainText('Todo el año')
})

test('Services show contacts, each site and its Events or Valley-wide coverage', async ({
  page,
}) => {
  await page.goto('/services/library-cards-and-homework-help')
  const main = page.getByRole('main')
  await expect(main.getByRole('link', { name: /Directions/ })).toHaveCount(2)
  await expect(main).toContainText('1401 E Flamingo Rd')
  await expect(main).toContainText('1771 Inner Circle Dr')
  const event = main.getByRole('link', { name: /Teen Open Mic Night/ })
  await expect(event).toContainText('Clark County Library')
  await expect(event).toContainText('Ages 13–18')
  await expect(event).toContainText('Free')
  await expect(event).toContainText(/6:00\s*–\s*8:00\s*PM/)
  await expect(event.locator('time')).toBeVisible()
  await expect(
    main.getByRole('link', { name: /Las Vegas-Clark County Library District/ }),
  ).toHaveAttribute('href', 'https://lvccld.org')
  await page.goto('/es/servicios/nevada-211')
  await expect(main).toContainText('En todo el valle')
  await expect(main).toContainText('Todos los días, las 24 horas')
  await expect(main.getByRole('link', { name: /Llamar/ })).toHaveAttribute('href', 'tel:211')
  await expect(main.getByRole('link', { name: /Cómo llegar/ })).toHaveCount(0)
  await expect(main).not.toContainText('Próximos eventos aquí')
})

test('Place and Service actions fit on narrow screens in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of [
    '/places/discovery-childrens-museum',
    '/es/lugares/discovery-childrens-museum',
    '/services/library-cards-and-homework-help',
    '/es/servicios/library-cards-and-homework-help',
  ]) {
    await page.goto(path)
    const main = page.getByRole('main')
    await expect(main.locator('a[href^="tel:"]')).toBeVisible()
    await expect(main.locator('a[href^="https://www.google.com/maps/"]').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await main.evaluate((el) => el.scrollWidth <= el.clientWidth), path).toBe(true)
  }
})
