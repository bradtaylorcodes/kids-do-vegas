import { expect, test, type Page } from '@playwright/test'
import type { CollectionSlug } from 'payload'

import { localEditor } from '../../src/seed/localEditor'
import { login } from '../helpers/login'
import { findOne } from '../helpers/records'

/**
 * Saving in the admin refreshes the public pages that show what changed (ADR 0004). Only a
 * production build caches pages: `pnpm dev` renders every request, so these would pass
 * without any revalidation. Each test loads its page first, so it is cached before the edit,
 * and puts back what it changed.
 */
test.beforeEach(async ({ page, request }) => {
  const response = await request.get('/places/green-valley-library')
  expect(
    response.headers()['x-nextjs-cache'],
    'Listing pages are not being cached, so revalidation can’t be tested. If `pnpm test:e2e` ' +
      'reused your `pnpm dev`, stop it and run against a production build: `pnpm build`, then ' +
      '`CI=1 pnpm test:e2e` (AGENTS.md).',
  ).toBeDefined()

  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
})

/** Changes a field in the admin and saves, as the Editor would. */
const editInAdmin = async (
  page: Page,
  collection: CollectionSlug,
  id: number,
  locale: 'en' | 'es',
  field: string,
  value: string,
) => {
  await page.goto(`/admin/collections/${collection}/${id}?locale=${locale}`)
  await page.fill(`#field-${field}`, value)
  await page.click('#action-save')
  await expect(page.getByText('Updated successfully.')).toBeVisible()
}

/** Updates a field through the REST API, as the signed-in Editor. */
const updateField = async (
  page: Page,
  collection: CollectionSlug,
  id: number,
  locale: 'en' | 'es',
  data: Record<string, string | number | null>,
) => {
  const response = await page.request.patch(`/api/${collection}/${id}?locale=${locale}`, { data })
  expect(response.ok(), `updating ${collection} ${id}`).toBe(true)
}

/** Visits a page and returns its main content. */
const visit = async (page: Page, path: string) => {
  const response = await page.goto(path)
  expect(response?.status(), path).toBe(200)
  return page.getByRole('main')
}

test('editing a Service’s Spanish refreshes its Spanish page and keeps its English one', async ({
  page,
}) => {
  // An Edited Service, so changing its Spanish leaves its Translation Status as it was.
  const { id } = await findOne(page.request, 'listings', 'title', 'Free Grocery Distribution')
  const spanishPage = '/es/servicios/free-grocery-distribution'
  const englishPage = '/services/free-grocery-distribution'
  const original = 'Alimentos gratuitos para familias, sin necesidad de registrarse.'
  const english = 'Free groceries for families, no sign-up needed.'
  const edited = `Alimentos gratuitos para familias, cada mes ${Date.now()}.`
  await expect(await visit(page, spanishPage)).toContainText(original)
  await expect(await visit(page, englishPage)).toContainText(english)

  try {
    await editInAdmin(page, 'listings', id, 'es', 'description', edited)

    await expect(await visit(page, spanishPage)).toContainText(edited)
    const englishMain = await visit(page, englishPage)
    await expect(englishMain).toContainText(english)
    await expect(englishMain).not.toContainText(edited)
  } finally {
    await updateField(page, 'listings', id, 'es', { description: original })
  }
  await expect(await visit(page, spanishPage)).toContainText(original)
})

test('renaming a Location refreshes an Event at it', async ({ page }) => {
  const { slug } = await findOne(page.request, 'listings', 'title', 'Teen Open Mic Night')
  const { id } = await findOne(page.request, 'locations', 'name', 'Clark County Library')
  const eventPage = `/events/${slug}`
  const renamed = `Clark County Library ${Date.now()}`
  await expect(await visit(page, eventPage)).toContainText('Clark County Library, East')

  try {
    await editInAdmin(page, 'locations', id, 'en', 'name', renamed)

    await expect(await visit(page, eventPage)).toContainText(`${renamed}, East`)
  } finally {
    await updateField(page, 'locations', id, 'en', { name: 'Clark County Library' })
  }
})

test('renaming a Category refreshes a Place in it', async ({ page }) => {
  const { id } = await findOne(page.request, 'categories', 'slug', 'music-arts')
  const placePage = '/places/teen-makerspace'
  const renamed = `Music, Arts & Crafts ${Date.now()}`
  await expect(await visit(page, placePage)).toContainText('Music & Arts')

  try {
    await editInAdmin(page, 'categories', id, 'en', 'name', renamed)

    await expect(await visit(page, placePage)).toContainText(renamed)
  } finally {
    await updateField(page, 'categories', id, 'en', { name: 'Music & Arts' })
  }
})

test('renaming an Area refreshes an Event through its Location', async ({ page }) => {
  const { slug } = await findOne(page.request, 'listings', 'title', 'Dinosaur Discovery Day')
  const { id } = await findOne(page.request, 'areas', 'slug', 'downtown-central')
  const eventPage = `/es/eventos/${slug}`
  const renamed = `Downtown ${Date.now()}`
  await expect(await visit(page, eventPage)).toContainText(
    'Discovery Children’s Museum, Downtown/Central',
  )

  try {
    await editInAdmin(page, 'areas', id, 'en', 'name', renamed)

    await expect(await visit(page, eventPage)).toContainText(
      `Discovery Children’s Museum, ${renamed}`,
    )
  } finally {
    await updateField(page, 'areas', id, 'en', { name: 'Downtown/Central' })
  }
})

test('changing a Category moves its Listings between cached Directories', async ({ page }) => {
  const { id } = await findOne(page.request, 'categories', 'slug', 'music-arts')
  const check = async (path: string, count: number) => {
    const main = await visit(page, path)
    await expect(main.getByRole('link', { name: /Teen Makerspace/ })).toHaveCount(count)
  }
  await check('/things-to-do', 1)
  await check('/resources', 0)
  try {
    await updateField(page, 'categories', id, 'en', { directories: 'family' })
    await check('/things-to-do', 0)
    await check('/resources', 1)
  } finally {
    await updateField(page, 'categories', id, 'en', { directories: 'outings' })
  }
})

test('setting and clearing a Listing override refreshes both cached Directories', async ({
  page,
}) => {
  const { id } = await findOne(page.request, 'listings', 'title', 'Cornerstone Park')
  const check = async (family: boolean) => {
    for (const [path, visible] of [
      ['/things-to-do', !family],
      ['/resources', family],
      ['/es/que-hacer', !family],
      ['/es/recursos', family],
    ] as const) {
      const main = await visit(page, path + '?q=cornerstone')
      await expect(main.locator('article a[href$="/cornerstone-park"]')).toHaveCount(
        visible ? 1 : 0,
      )
    }
  }
  await check(false)
  try {
    await updateField(page, 'listings', id, 'en', { directoryOverride: 'family' })
    await check(true)
  } finally {
    await updateField(page, 'listings', id, 'en', { directoryOverride: null })
  }
  await check(false)
})

test('editing a Listing, its Location or its Area refreshes the cached Directory', async ({
  page,
}) => {
  const listing = await findOne(page.request, 'listings', 'title', 'Boulder City Library')
  const location = await findOne(page.request, 'locations', 'name', 'Boulder City Library')
  const area = await findOne(page.request, 'areas', 'slug', 'boulder-city')
  const henderson = await findOne(page.request, 'areas', 'slug', 'henderson')
  const directory = '/things-to-do?category=libraries'
  const card = async () =>
    (await visit(page, directory))
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { name: /^Boulder City Library/ }) })
  await expect(await card()).toContainText('Boulder City')
  const stamp = Date.now()

  try {
    await editInAdmin(page, 'listings', listing.id, 'en', 'title', `Boulder City Library ${stamp}`)
    await expect(await card()).toContainText(`Boulder City Library ${stamp}`)

    await editInAdmin(page, 'areas', area.id, 'en', 'name', `Boulder ${stamp}`)
    await expect(await card()).toContainText(`Boulder ${stamp}`)

    // Moving the Location to Henderson moves the Listing into that Area's results.
    const filtered = '/things-to-do?category=libraries&area=henderson'
    await expect((await visit(page, filtered)).getByRole('article')).toHaveCount(1)
    await updateField(page, 'locations', location.id, 'en', { area: henderson.id })
    await expect((await visit(page, filtered)).getByRole('article')).toHaveCount(2)
  } finally {
    await updateField(page, 'locations', location.id, 'en', { area: area.id })
    await updateField(page, 'areas', area.id, 'en', { name: 'Boulder City' })
    await updateField(page, 'listings', listing.id, 'en', { title: 'Boulder City Library' })
  }
})

for (const [collection, field, original, path] of [
  [
    'locations',
    'address',
    '2797 N Green Valley Pkwy, Henderson, NV 89014',
    '/places/green-valley-library',
  ],
  ['organizations', 'name', 'Henderson Libraries', '/places/green-valley-library'],
  ['amenities', 'name', 'Splash pad', '/places/cornerstone-park'],
  ['listings', 'title', 'Toddler Storytime', '/places/boulder-city-library'],
] as const) {
  test('editing ' + collection + ' refreshes a cached Place', async ({ page }) => {
    const { id } = await findOne(page.request, collection, field, original)
    await expect(await visit(page, path)).toContainText(original)
    const updated = original + ' ' + Date.now()
    try {
      await updateField(page, collection, id, 'en', { [field]: updated })
      await expect(await visit(page, path)).toContainText(updated)
    } finally {
      await updateField(page, collection, id, 'en', { [field]: original })
    }
  })
}

test('Category edits refresh parent and child pages in both languages', async ({ page }) => {
  const { id } = await findOne(page.request, 'categories', 'slug', 'libraries')
  const parent = await findOne(page.request, 'categories', 'slug', 'education')
  const check = async (nested: boolean) => {
    for (const prefix of ['/categories', '/es/categorias']) {
      const top = await visit(page, prefix + '/education')
      await expect(top.locator('a[href$="/green-valley-library"]')).toHaveCount(nested ? 1 : 0)
      await expect(top.locator('a[href$="/libraries"]')).toHaveCount(nested ? 1 : 0)
      const child = await visit(page, prefix + '/libraries')
      await expect(child.locator('a[href$="/education"]')).toHaveCount(nested ? 1 : 0)
      await expect(child.getByRole('article')).toHaveCount(3)
    }
  }
  await check(false)
  try {
    await updateField(page, 'categories', id, 'en', { parent: parent.id })
    await check(true)
  } finally {
    await updateField(page, 'categories', id, 'en', { parent: null })
  }
  await check(false)
})

test('the localized Category introduction and metadata refresh together', async ({ page }) => {
  const { id, description } = await findOne<{ id: number; description: string }>(
    page.request,
    'categories',
    'slug',
    'libraries',
  )
  const path = '/categories/libraries'
  await expect(await visit(page, path)).toContainText(description)
  try {
    for (const [value, expected] of [
      ['New library guide', 'New library guide'],
      [null, 'Explore Libraries for families across the Las Vegas Valley.'],
    ] as const) {
      await updateField(page, 'categories', id, 'en', { description: value })
      await expect(await visit(page, path)).toContainText(expected)
      await expect(page.locator('meta[name=description]')).toHaveAttribute('content', expected)
    }
  } finally {
    await updateField(page, 'categories', id, 'en', { description })
  }
})

test('Area, Location and Event edits refresh the Area page in both languages', async ({ page }) => {
  const area = await findOne(page.request, 'areas', 'slug', 'henderson')
  const east = await findOne(page.request, 'areas', 'slug', 'east')
  const location = await findOne(page.request, 'locations', 'name', 'Cornerstone Park')
  const event = await findOne(page.request, 'listings', 'title', 'Winter Lights Walk')
  const paths = ['/areas/henderson', '/es/areas/henderson']
  const expectLinks = async (href: string, count: number) => {
    for (const path of paths)
      await expect((await visit(page, path)).locator(`a[href$="${href}"]`)).toHaveCount(count)
  }
  const parkLink = '/cornerstone-park'
  const eventLink = `/${event.slug}`
  await expectLinks(parkLink, 1)
  await expectLinks(eventLink, 1)
  try {
    await updateField(page, 'listings', event.id, 'en', { eventKind: 'regular' })
    await expectLinks(eventLink, 0)
    await updateField(page, 'locations', location.id, 'en', { area: east.id })
    await expectLinks(parkLink, 0)
    const name = `Henderson ${Date.now()}`
    await updateField(page, 'areas', area.id, 'en', { name })
    for (const path of paths)
      await expect((await visit(page, path)).getByRole('heading', { level: 1 })).toHaveText(name)
  } finally {
    await updateField(page, 'areas', area.id, 'en', { name: 'Henderson' })
    await updateField(page, 'locations', location.id, 'en', { area: area.id })
    await updateField(page, 'listings', event.id, 'en', { eventKind: 'special' })
  }
})
