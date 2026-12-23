import { expect, test } from '@playwright/test'

import { referenceAreas, referenceCategories } from '../../src/seed/reference'

for (const locale of ['en', 'es'] as const) {
  test(`home links to every launch Category in ${locale}`, async ({ page }) => {
    await page.goto(locale === 'en' ? '/' : '/es')
    const prefix = locale === 'en' ? '/categories' : '/es/categorias'
    const links = await page
      .locator('main a')
      .evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')))
    for (const { slug, name } of referenceCategories) {
      const path = prefix + '/' + slug
      const shortcut = slug === 'libraries' || slug === 'parks-playgrounds'
      expect(
        links.filter((href) => href === path),
        path,
      ).toHaveLength(shortcut ? 2 : 1)
      const response = await page.goto(path + '?free=1')
      expect(response?.status(), path).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name[locale])
      await expect(page.locator('input[name=free]')).toBeChecked()
    }
  })
}

test('a homepage search opens matching resources and a working detail link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('Cornerstone')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/search\?q=Cornerstone$/)
  await expect(page.getByRole('heading', { name: 'Winter Lights Walk' })).toBeVisible()
  await page.getByRole('heading', { name: 'Cornerstone Park' }).click()
  await expect(page).toHaveURL(/\/places\/cornerstone-park$/)
})

test('category tiles combine with filters and keep the selection across languages', async ({
  page,
}) => {
  await page.goto('/things-to-do')
  await page.getByRole('link', { name: 'Libraries', exact: true }).click()
  await expect(page).toHaveURL(/\/categories\/libraries$/)
  await expect(page.getByRole('article')).toHaveCount(3)
  await page.locator('select[name=area]').selectOption('henderson')
  await page.locator('summary.age-trigger').click()
  await page.getByRole('checkbox', { name: 'Baby' }).check()
  await page.getByRole('checkbox', { name: 'Teen' }).check()
  await page.getByRole('checkbox', { name: 'Free only' }).check()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await page.getByRole('link', { name: 'Español' }).click()
  await expect(page).toHaveURL(/\/es\/categorias\/libraries\?/)
  await expect(page.getByRole('article')).toContainText('Green Valley Library')
  expect(new URL(page.url()).searchParams.getAll('age')).toEqual(['baby', 'teen'])
  await page.getByRole('link', { name: 'Borrar todo' }).click()
  await expect(page.getByRole('article')).toHaveCount(3)
  await page.goto('/es/eventos')
  await page.getByRole('navigation', { name: 'Páginas de resultados' }).getByText('2').click()
  await expect(page.getByRole('article').first()).toBeVisible()
  await expect(page).toHaveURL(/page=2/)
})

test('the week shows upcoming events with links and supports free-only filtering', async ({
  page,
}) => {
  await page.goto('/?day=week')
  await page.getByRole('checkbox', { name: 'Free only' }).check()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/free=1/)
  const cards = page.getByRole('article')
  await expect(cards.first()).toBeVisible()
  await expect(cards.filter({ hasNotText: 'Free' })).toHaveCount(0)
  await cards.first().getByRole('link').click()
  await expect(page).toHaveURL(/\/events\//)
})

test('filtering Events keeps the day out of the URL until a visitor picks one', async ({
  page,
}) => {
  await page.goto('/events')
  await page.getByRole('checkbox', { name: 'Free only' }).check()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/free=1/)
  expect(new URL(page.url()).searchParams.has('day')).toBe(false)
  await page.getByRole('link', { name: 'All week', exact: true }).click()
  await expect(page).toHaveURL(/day=week/)
  await page.getByRole('checkbox', { name: 'Free only' }).uncheck()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).not.toHaveURL(/free=1/)
  expect(new URL(page.url()).searchParams.get('day')).toBe('week')
})

test('on a phone the age labels toggle without losing the open choices', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/things-to-do')
  await page.locator('summary.age-trigger').click()
  await page.getByText('Toddler', { exact: true }).click()
  await expect(page.locator('summary.age-trigger')).toContainText('Toddler')
  await page.getByText('Teen', { exact: true }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/age=toddler&age=teen/)
})

test('swimming finds upcoming Events and Things to Do, and related listings share a Location', async ({
  page,
}) => {
  await page.goto('/search?q=swimming')
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Places to go' })).toBeVisible()
  await page
    .getByRole('link', { name: /Family Swim Night/ })
    .first()
    .click()
  await page.getByRole('link', { name: /Pavilion Center Pool Open Swim/ }).click()
  await expect(page.getByRole('heading', { name: 'Upcoming events here' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Family Swim Night/ }).first()).toBeVisible()
})

test('family assistance is in Family Resources and area searches retain Valley-wide help', async ({
  page,
}) => {
  await page.goto('/resources')
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByRole('main')).toContainText('Nevada 211')
  await expect(page.getByRole('main')).not.toContainText('Cornerstone Park')
  await page.goto('/areas')
  await page.getByRole('link', { name: 'Henderson', exact: true }).click()
  await expect(page).toHaveURL(/\/areas\/henderson$/)
  await expect(page.getByRole('main')).toContainText('Cornerstone Park')
  await expect(page.getByRole('main')).toContainText('Nevada 211')
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the Events tab stays selected when applying Category filters', async ({ page }) => {
    await page.goto('/categories/sports-swim')
    await page.getByRole('link', { name: 'Events 2', exact: true }).click()
    await page.getByRole('searchbox').fill('Swim')
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page).toHaveURL(/tab=events/)
    await expect(page.getByRole('article')).toHaveCount(2)
    await expect(page.getByRole('article').first()).toContainText('Family Swim Night')
  })

  test('changing Category clears incompatible Amenities from tiles and GET forms', async ({
    page,
  }) => {
    for (const via of ['tile', 'form']) {
      await page.goto('/things-to-do?amenity=splash-pad')
      if (via === 'tile') {
        await page.getByRole('link', { name: 'Libraries', exact: true }).click()
      } else {
        await page.getByLabel('Category').selectOption('libraries')
        await page.getByRole('button', { name: 'Apply filters' }).click()
      }
      await expect(page).toHaveURL(
        via === 'tile' ? /\/categories\/libraries$/ : /category=libraries#results$/,
      )
      await expect(page.getByRole('article')).toHaveCount(3)
      expect(new URL(page.url()).searchParams.has('amenity')).toBe(false)
    }
  })

  test('the Directory filters work, Amenity seasons included', async ({ page }) => {
    await page.goto('/things-to-do')
    await page.getByLabel('Category').selectOption('parks-playgrounds')
    await page.getByRole('checkbox', { name: 'Splash pad' }).check()
    await page.getByLabel('Visiting on').fill('2026-07-04')
    await page.locator('summary.age-trigger').click()
    await page.getByRole('checkbox', { name: 'Elementary' }).check()
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page).toHaveURL(/category=parks-playgrounds/)
    expect(new URL(page.url()).searchParams.getAll('age')).toEqual(['elementary'])
    await expect(page.getByRole('article')).toHaveCount(1)
    await expect(page.getByRole('article')).toContainText('Cornerstone Park')

    // The splash pad is closed in December.
    await page.getByLabel('Visiting on').fill('2026-12-24')
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page.getByRole('article')).toHaveCount(0)
    await expect(page.getByText('No matches. Try a different filter.')).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'Clear all' }).first().click()
    await expect(page).toHaveURL(/\/things-to-do#results$/)
    await expect(page.getByRole('article').first()).toBeVisible()
  })
})

test('a view filtered only by Category points search engines to the Category', async ({ page }) => {
  await page.goto('/es/que-hacer?category=libraries')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    /\/es\/categorias\/libraries$/,
  )
  await expect(page.locator('link[hreflang=en]')).toHaveAttribute(
    'href',
    /\/categories\/libraries$/,
  )
  await expect(page).toHaveTitle(/^Qué hacer/)
})

test('seasonal keywords in park descriptions respect the date in both languages', async ({
  page,
}) => {
  for (const [path, query] of [
    ['/things-to-do', 'splash+pad'],
    ['/es/que-hacer', 'area+de+chapoteo'],
  ] as const) {
    const park = page.locator('article a[href$="/cornerstone-park"]')
    await page.goto(path + '?q=' + query + '&date=2026-07-04')
    await expect(park).toBeVisible()
    await page.goto(path + '?q=' + query + '&date=2026-12-24')
    await expect(park).toHaveCount(0)
    await page.goto(path + '?q=cornerstone&date=2026-12-24')
    await expect(park).toBeVisible()
  }
})

test('Category tabs show filtered counts and keep filters in both languages', async ({ page }) => {
  await page.goto('/categories/libraries?area=henderson')
  const tabs = page.getByRole('navigation', { name: 'Listing types' })
  await expect(tabs.getByRole('link')).toHaveText(['All 1', 'Places 1', 'Services 0'])
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /Find a nearby library/,
  )
  await expect(page.locator('link[hreflang=es]')).toHaveAttribute(
    'href',
    /\/es\/categorias\/libraries$/,
  )
  await tabs.getByRole('link', { name: 'Places 1' }).click()
  await expect(page).toHaveURL(/tab=places/)
  await page.getByRole('link', { name: 'Español' }).click()
  await expect(page).toHaveURL(/\/es\/categorias\/libraries\?.*tab=places/)
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.locator('select[name=area]')).toHaveValue('henderson')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bibliotecas')
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /Encuentra una biblioteca/,
  )
})

test('unknown Category slugs return 404', async ({ request }) => {
  for (const prefix of ['/categories', '/es/categorias'])
    expect((await request.get(prefix + '/missing-category')).status()).toBe(404)
})

test('Family Resources points only its Category-only view to the standalone page', async ({
  page,
}) => {
  await page.goto('/resources?category=family-assistance')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    /\/categories\/family-assistance$/,
  )
  await page.goto('/resources?category=family-assistance&free=1')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/resources$/)
})

test('Category pages fit narrow phones in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 })
  for (const path of [
    '/categories/parks-playgrounds',
    '/es/categorias/sports-swim',
    '/es/categorias/libraries',
  ]) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320)
  }
})

test('age choices can be reviewed, cleared and dismissed without submitting', async ({ page }) => {
  await page.goto('/categories/libraries')
  const age = page.locator('summary.age-trigger')
  await age.click()
  await expect(page.locator('input[name=age]')).toHaveCount(6)
  const any = page.getByRole('radio', { name: 'Fits any child' })
  await expect(any).toBeHidden()
  await page.getByRole('checkbox', { name: 'Teen' }).check()
  await expect(any).toBeHidden()
  await page.getByRole('checkbox', { name: 'Elementary', exact: true }).check()
  await any.check()
  await expect(age).toContainText('2 groups')
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(age).toBeFocused()
  await expect(any).toBeHidden()
  await age.click()
  await expect(any).toBeChecked()
  await page.getByRole('button', { name: 'Clear ages' }).click()
  await expect(age).toContainText('Any age')
  await page.keyboard.press('Escape')
  await expect(age).toBeFocused()
  await expect(page).toHaveURL(/libraries$/)
})

test('the floating age menu stays inside narrow screens without moving the form or results', async ({
  page,
}) => {
  for (const [width, path] of [
    [320, '/es/categorias/libraries'],
    [375, '/things-to-do'],
    [768, '/resources'],
  ] as const) {
    await page.setViewportSize({ width, height: 720 })
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    const trigger = page.locator('summary.age-trigger')
    const menu = page.locator('summary.age-trigger + div')
    await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const layout = () =>
      page
        .locator('summary.age-trigger, main form button:not([type])')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top))
    const before = await layout()
    const first = page.getByRole('article').first()
    const result = await first.boundingBox()
    await trigger.click()
    await expect(menu).toBeVisible()
    await page.locator('input[value=baby]').check()
    await page.locator('input[value=teen]').check()
    expect(await layout()).toEqual(before)
    expect(await first.boundingBox()).toEqual(result)
    const bounds = await menu.boundingBox()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width)
    expect(bounds!.y).toBeGreaterThanOrEqual(0)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(720)
    await page.mouse.click(2, 350)
    await expect(menu).toBeHidden()
  }
})

for (const prefix of ['', '/es']) {
  test(`${prefix || '/'} lists every Area and each opens its page`, async ({ page }) => {
    await page.goto(prefix + '/areas')
    const links = page.locator(`main a[href^="${prefix}/areas/"]`)
    // The admin tests add Areas of their own.
    expect(await links.allTextContents()).toEqual(
      expect.arrayContaining(referenceAreas.map((a) => a.name)),
    )
    for (const { slug, name } of referenceAreas) {
      const response = await page.goto(`${prefix}/areas/${slug}`)
      expect(response?.status(), slug).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    }
  })
}

test('an Area page separates its Listings, Valley-wide ones and Special Events', async ({
  page,
}) => {
  await page.goto('/areas/henderson')
  const section = (name: string) =>
    page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name }) })
  const titles = (name: string) => section(name).getByRole('heading', { level: 3 })
  await expect(titles('Places and services')).toHaveText([
    'Cornerstone Park',
    'Green Valley Library',
  ])
  await expect(titles('Serves the whole valley')).toHaveText(['Nevada 211', 'Online Tutoring'])
  await expect(titles('Upcoming special events')).toHaveText([
    'Winter Lights Walk',
    'Gingerbread House Workshop',
  ])
  await section('Upcoming special events').getByRole('link', { name: 'See all events' }).click()
  await expect(page).toHaveURL(/\/events\?area=henderson#events$/)
})

test('Area and Day Trips pages have their own wording and pair their languages', async ({
  page,
}) => {
  for (const [path, title, description] of [
    [
      '/areas/henderson',
      /^Kids activities in Henderson/,
      'Things to do and family resources in Henderson.',
    ],
    [
      '/es/areas/henderson',
      /^Actividades para niños en Henderson/,
      'Actividades y recursos para familias en Henderson.',
    ],
    ['/areas/day-trips', /^Day trips with kids/, /Family outings beyond the Las Vegas Valley/],
    ['/es/areas/day-trips', /^Excursiones de un día/, /Paseos en familia fuera del valle/],
  ] as const) {
    await page.goto(path + '?free=1')
    await expect(page).toHaveTitle(title)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', description)
    await expect(page.getByRole('main')).toContainText(description)
    const en = path.replace('/es', '')
    for (const [selector, href] of [
      ['link[rel=canonical]', path],
      ['link[hreflang=en]', en],
      ['link[hreflang=es]', '/es' + en],
    ])
      await expect(page.locator(selector)).toHaveAttribute(
        'href',
        new RegExp(`^https?://[^/]+${href}$`),
      )
  }
})

test('a Directory filtered only by Area points search engines to the Area', async ({ page }) => {
  for (const [path, canonical] of [
    ['/resources?area=henderson', /\/areas\/henderson$/],
    ['/things-to-do?area=henderson', /\/areas\/henderson$/],
    ['/es/recursos?area=henderson', /\/es\/areas\/henderson$/],
    ['/resources?area=henderson&free=1', /\/resources$/],
    ['/resources?area=nowhere', /\/resources$/],
  ] as const) {
    await page.goto(path)
    await expect(page.locator('link[rel=canonical]'), path).toHaveAttribute('href', canonical)
  }
})

test('unknown Area slugs return 404', async ({ request }) => {
  for (const prefix of ['/areas', '/es/areas'])
    expect((await request.get(prefix + '/nowhere')).status()).toBe(404)
})

test('Area pages and their age menu fit narrow phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 })
  for (const path of ['/areas/southwest-enterprise', '/es/areas/henderson']) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    await page.locator('summary.age-trigger').click()
    const menu = (await page.locator('summary.age-trigger + div').boundingBox())!
    expect(menu.x).toBeGreaterThanOrEqual(0)
    expect(menu.x + menu.width).toBeLessThanOrEqual(320)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320)
  }
})

test.describe('Area filters without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('narrow every section and can be cleared', async ({ page }) => {
    await page.goto('/areas/summerlin')
    await expect(page.getByRole('main')).toContainText('Pavilion Center Pool Open Swim')
    await page.getByRole('checkbox', { name: 'Free only' }).check()
    await page.locator('summary.age-trigger').click()
    await page.getByRole('checkbox', { name: 'Baby' }).check()
    await page.getByRole('button', { name: 'Apply filters' }).click()
    await expect(page).toHaveURL(/\/areas\/summerlin\?.*free=1/)
    await expect(page.getByRole('article').getByRole('heading')).toHaveText([
      'Library Cards and Homework Help',
      'Nevada 211',
    ])
    await page.getByRole('main').getByRole('link', { name: 'Clear all' }).click()
    await expect(page.getByRole('main')).toContainText('Pavilion Center Pool Open Swim')
  })
})
