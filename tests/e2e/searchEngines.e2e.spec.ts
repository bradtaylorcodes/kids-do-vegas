import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

import { localEditor } from '../../src/seed/localEditor'
import { referenceAreas, referenceCategories } from '../../src/seed/reference'
import { login } from '../helpers/login'
import { deleteListings, findOne } from '../helpers/records'

type Node = { '@type': string; [property: string]: unknown }

/** The page's schema.org nodes. Fails if the JSON doesn't parse. */
const structuredData = async (page: Page, path: string): Promise<Node[]> => {
  expect((await page.goto(path))?.status(), path).toBe(200)
  const scripts = page.locator('script[type="application/ld+json"]')
  await expect(scripts, path).toHaveCount(1)
  const data = JSON.parse((await scripts.textContent())!)
  expect(data['@context']).toBe('https://schema.org')
  return data['@graph']
}

const breadcrumbs = (nodes: Node[]) => {
  const list = nodes.find((node) => node['@type'] === 'BreadcrumbList')
  const items = list?.itemListElement as { position: number; name: string; item: string }[]
  expect(items.map(({ position }) => position)).toEqual(items.map((_, i) => i + 1))
  return items.map(({ name, item }) => [name, new URL(item).pathname])
}

/** A page's title and meta description. Fails if the page doesn't load. */
const metadata = async (request: APIRequestContext, path: string) => {
  const response = await request.get(path)
  expect(response.status(), path).toBe(path.endsWith('/no-such-page') ? 404 : 200)
  const html = await response.text()
  return {
    title: html.match(/<title>(.*?)<\/title>/)?.[1]?.trim() ?? '',
    description: html.match(/<meta name="description" content="(.*?)"/)?.[1]?.trim() ?? '',
  }
}

/** Fails if any of these pages lacks a title or description, or repeats another's. */
const expectUniqueMetadata = async (request: APIRequestContext, paths: string[]) => {
  const seen = { title: new Map<string, string>(), description: new Map<string, string>() }
  // A few at a time: this can visit every page.
  for (let i = 0; i < paths.length; i += 6) {
    await Promise.all(
      paths.slice(i, i + 6).map(async (path) => {
        const found = await metadata(request, path)
        for (const field of ['title', 'description'] as const) {
          const value = found[field]
          expect(value, `${field} of ${path}`).not.toBe('')
          expect(seen[field].get(value), `${path} repeats this ${field}: ${value}`).toBe(undefined)
          seen[field].set(value, path)
        }
      }),
    )
  }
}

const sitemapUrls = async (request: APIRequestContext) => {
  const response = await request.get('/sitemap.xml')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('xml')
  const xml = await response.text()
  return [...xml.matchAll(/<url>(.*?)<\/url>/gs)].map(([, entry]) => ({
    path: new URL(entry.match(/<loc>(.*?)<\/loc>/)![1]).pathname,
    alternates: Object.fromEntries(
      [...entry.matchAll(/hreflang="(.*?)" href="(.*?)"/g)].map(([, lang, href]) => [
        lang,
        new URL(href).pathname,
      ]),
    ),
  }))
}

test('a Place is a LocalBusiness at its Location, in the page’s language', async ({ page }) => {
  // No name here: listingStatus.e2e.spec.ts renames this Place in Spanish.
  for (const [path, hours] of [
    ['/places/cornerstone-park', 'Daily, 6am to 11pm'],
    ['/es/lugares/cornerstone-park', 'Todos los días, de 6am a 11pm'],
  ]) {
    const nodes = await structuredData(page, path)
    expect(nodes.map((node) => node['@type'])).toEqual(['LocalBusiness', 'BreadcrumbList'])
    expect(nodes[0]).toMatchObject({
      address: '1600 Wigwam Pkwy, Henderson, NV 89074',
      description: hours,
      url: expect.stringMatching(new RegExp(`^https?://[^/]+${path}$`)),
    })
  }

  for (const [path, name] of [
    ['/places/discovery-childrens-museum', 'Discovery Children’s Museum'],
    ['/es/lugares/discovery-childrens-museum', 'Museo Infantil Discovery'],
  ]) {
    const [museum] = await structuredData(page, path)
    expect(museum).toMatchObject({
      name,
      telephone: '702-555-0104',
      url: 'https://discoverykidslv.org',
      parentOrganization: { '@type': 'Organization', name: 'Discovery Children’s Museum' },
    })
  }
})

test('a Service is offered at each of its Locations', async ({ page }) => {
  const [one, oneLocation, ...rest] = await structuredData(
    page,
    '/es/servicios/free-grocery-distribution',
  )
  expect(one).toMatchObject({
    '@type': 'Service',
    name: 'Entrega gratuita de alimentos',
    provider: { '@type': 'Organization', name: 'Three Square Food Bank' },
  })
  expect(oneLocation).toMatchObject({
    '@type': 'LocalBusiness',
    name: 'Three Square Food Bank',
    description: 'Segundo sábado, de 9 a 11am',
  })
  expect(rest.map((node) => node['@type'])).toEqual(['BreadcrumbList'])

  const nodes = await structuredData(page, '/services/library-cards-and-homework-help')
  expect(nodes.map((node) => node['@type'])).toEqual([
    'Service',
    'LocalBusiness',
    'LocalBusiness',
    'BreadcrumbList',
  ])
  const [several, ...locations] = nodes.slice(0, 3)
  expect(several).not.toHaveProperty('areaServed')
  const ids = locations.map((location) => location['@id'])
  expect(new Set(ids).size).toBe(2)
  for (const id of ids)
    expect(id).toMatch(/^https?:\/\/[^/]+\/services\/library-cards-and-homework-help#location-\d+$/)
  expect(several.availableChannel).toEqual(
    locations.map((location) => ({
      '@type': 'ServiceChannel',
      serviceLocation: { '@id': location['@id'] },
    })),
  )
  expect(locations.map(({ name }) => name)).toEqual(['Clark County Library', 'Summerlin Library'])
  // The Service has a description, phone and website, but they aren't the branches' own.
  for (const location of locations) {
    expect(location).not.toHaveProperty('description')
    expect(location).not.toHaveProperty('telephone')
    expect(location).not.toHaveProperty('url')
  }
})

test('a Valley-wide Service serves the Las Vegas Valley', async ({ page }) => {
  for (const [path, valley] of [
    ['/services/nevada-211', 'Las Vegas Valley'],
    ['/es/servicios/nevada-211', 'Valle de Las Vegas'],
  ]) {
    const nodes = await structuredData(page, path)
    expect(nodes.map((node) => node['@type'])).toEqual(['Service', 'BreadcrumbList'])
    expect(nodes[0].areaServed).toEqual({ '@type': 'Place', name: valley })
  }
})

test('breadcrumbs lead from the home page to Listings, Categories and Areas', async ({ page }) => {
  expect(breadcrumbs(await structuredData(page, '/services/nevada-211'))).toEqual([
    ['Kids Do Vegas', '/'],
    ['Family resources', '/resources'],
    ['Family Assistance', '/categories/family-assistance'],
    ['Nevada 211', '/services/nevada-211'],
  ])
  expect(breadcrumbs(await structuredData(page, '/es/categorias/libraries'))).toEqual([
    ['Kids Do Vegas', '/es'],
    ['Qué hacer', '/es/que-hacer'],
    ['Bibliotecas', '/es/categorias/libraries'],
  ])
  expect(breadcrumbs(await structuredData(page, '/es/areas/henderson'))).toEqual([
    ['Kids Do Vegas', '/es'],
    ['Áreas', '/es/areas'],
    ['Henderson', '/es/areas/henderson'],
  ])
})

test('the sitemap lists every page once in both languages, with alternates', async ({
  request,
}) => {
  const entries = await sitemapUrls(request)
  const paths = entries.map(({ path }) => path)
  expect(new Set(paths).size).toBe(paths.length)

  for (const [en, es] of [
    ['/', '/es'],
    ['/about', '/es/acerca-de'],
    ['/things-to-do', '/es/que-hacer'],
    ['/resources', '/es/recursos'],
    ['/areas', '/es/areas'],
    ...referenceAreas.map(({ slug }) => [`/areas/${slug}`, `/es/areas/${slug}`]),
    ...referenceCategories.map(({ slug }) => [`/categories/${slug}`, `/es/categorias/${slug}`]),
    ['/places/green-valley-library', '/es/lugares/green-valley-library'],
    ['/services/nevada-211', '/es/servicios/nevada-211'],
  ]) {
    for (const path of [en, es]) {
      expect(entries).toContainEqual({ path, alternates: { en, es, 'x-default': en } })
    }
  }
  // Signed out, the API returns only what visitors can see.
  const published = await (
    await request.get('/api/listings?where[kind][not_equals]=event&limit=0&depth=0')
  ).json()
  const listings = published.docs.flatMap(({ kind, slug }: { kind: string; slug: string }) =>
    kind === 'place'
      ? [`/places/${slug}`, `/es/lugares/${slug}`]
      : [`/services/${slug}`, `/es/servicios/${slug}`],
  )
  const listed = paths.filter((path) => /\/(places|lugares|services|servicios)\//.test(path))
  expect(listed.sort()).toEqual(listings.sort())
  expect(paths.filter((path) => /\/(events|eventos)/.test(path))).toEqual([])
})

test('robots.txt points to the sitemap, and both still carry noindex', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  const text = await robots.text()
  const sitemap = text.match(/^Sitemap: (https?:\/\/\S+)$/m)?.[1]
  expect(new URL(sitemap!).pathname).toBe('/sitemap.xml')
  expect(text).not.toContain('Disallow')
  for (const path of ['/robots.txt', '/sitemap.xml', '/places/cornerstone-park']) {
    expect((await request.get(path)).headers()['x-robots-tag'], path).toContain('noindex')
  }
})

test('404 pages have their own title and description', async ({ page }) => {
  for (const [path, title, description] of [
    ['/places/no-such-place', /^404 · We lost the trail/, /find that page/],
    ['/es/servicios/no-such-service', /^404 · Perdimos el camino/, /No encontramos/],
    ['/es/eventos/no-such-event', /^404 · Perdimos el camino/, /No encontramos/],
    ['/es/areas/no-such-area', /^404 · Perdimos el camino/, /No encontramos/],
  ] as const) {
    expect((await page.goto(path))?.status(), path).toBe(404)
    await expect(page).toHaveTitle(title)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', description)
  }
})

for (const [language, prefix, isSpanish, pages] of [
  ['English', '/events/', false, ['/events', '/search', '/no-such-page', '/categories/libraries']],
  [
    'Spanish',
    '/es/eventos/',
    true,
    ['/es/eventos', '/es/buscar', '/es/no-such-page', '/es/categorias/libraries'],
  ],
] as const) {
  test(`every ${language} page has its own title and description`, async ({ request }) => {
    const events = await (
      await request.get('/api/listings?where[kind][equals]=event&limit=0')
    ).json()
    const slugs: string[] = events.docs.map(({ slug }: { slug: string }) => slug)
    expect(slugs.length).toBeGreaterThan(0)
    const [calendar, search, missing, category] = pages
    const paths = [
      ...(await sitemapUrls(request))
        .map(({ path }) => path)
        .filter((path) => /^\/es(\/|$)/.test(path) === isSpanish),
      calendar,
      search,
      missing,
      `${category}?tab=places`,
      ...slugs.map((slug) => prefix + slug),
    ]

    await expectUniqueMetadata(request, paths)
  })
}

/** Publishes Listings through the API as the Editor, and deletes them after the check. */
const withListings = async (
  page: Page,
  listings: Record<string, unknown>[],
  check: (slugs: string[]) => Promise<void>,
) => {
  const ids: number[] = []
  const slugs: string[] = []
  try {
    for (const data of listings) {
      const created = await page.request.post('/api/listings?locale=en', {
        data: {
          ageRange: { min: 0, max: 227 },
          costTier: 'free',
          source: { kind: 'hand-entered' },
          _status: 'published',
          ...data,
        },
      })
      expect(created.status(), await created.text()).toBe(201)
      const { doc } = await created.json()
      ids.push(doc.id)
      slugs.push(doc.slug)
    }
    await check(slugs)
  } finally {
    await deleteListings(page.request, ids)
  }
}

test('later pages have their own title and description', async ({ page }) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
  const [outing, family, location] = await Promise.all([
    findOne(page.request, 'categories', 'slug', 'libraries'),
    findOne(page.request, 'categories', 'slug', 'family-assistance'),
    findOne(page.request, 'locations', 'name', 'Green Valley Library'),
  ])
  // One more than a page holds, in both Directories, one Area and one Category.
  const listings = Array.from({ length: 25 }, (_, i) => ({
    kind: 'service',
    title: `Paging Test ${i + 1}`,
    categories: [outing.id, family.id],
    locations: [location.id],
  }))
  await withListings(page, listings, async () => {
    for (const [paths, second] of [
      [['/things-to-do', '/resources', '/areas/henderson', '/categories/libraries'], 'Page 2'],
      [
        ['/es/que-hacer', '/es/recursos', '/es/areas/henderson', '/es/categorias/libraries'],
        'Página 2',
      ],
    ] as const) {
      const later = paths.map((path) =>
        path.endsWith('/libraries') ? `${path}?tab=services&page=2` : `${path}?page=2`,
      )
      for (const path of later) {
        const { title, description } = await metadata(page.request, path)
        expect(title, path).toContain(second)
        expect(description, path).toContain(second)
      }
      await expectUniqueMetadata(page.request, [...paths, `${paths[3]}?tab=services`, ...later])
    }
  })
})

test('Events at the same time without descriptions have their own metadata', async ({ page }) => {
  await login(page, localEditor)
  await expect(page).toHaveURL(/\/admin$/)
  const [category, ...organizations] = await Promise.all([
    findOne(page.request, 'categories', 'slug', 'libraries'),
    findOne(page.request, 'organizations', 'name', 'Henderson Libraries'),
    findOne(page.request, 'organizations', 'name', 'Three Square Food Bank'),
  ])
  const [henderson, threeSquare] = organizations
  // The last two differ only by Organization.
  const events = [
    { title: 'Metadata Test One' },
    { title: 'Metadata Test Two', organization: henderson.id },
    { title: 'Metadata Test Two', organization: threeSquare.id },
  ]
  const shared = {
    kind: 'event',
    categories: [category.id],
    startsAt: '2027-06-01T17:00:00.000Z',
    startsAt_tz: 'America/Los_Angeles',
    endsAt: '2027-06-01T18:00:00.000Z',
    endsAt_tz: 'America/Los_Angeles',
  }
  await withListings(
    page,
    events.map((event) => ({ ...shared, ...event })),
    async (slugs) => {
      for (const prefix of ['/events/', '/es/eventos/']) {
        const paths = slugs.map((slug) => prefix + slug)
        for (const [i, path] of paths.entries())
          expect((await metadata(page.request, path)).description, path).toContain(events[i].title)
        await expectUniqueMetadata(page.request, paths)
      }
    },
  )
})
