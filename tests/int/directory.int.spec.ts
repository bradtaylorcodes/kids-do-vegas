import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  browseLink,
  readFilters,
  type Directory,
  type Query,
} from '../../src/components/browseFilters'
import {
  directoryPageSize,
  searchArea,
  searchCategory,
  searchDirectory,
} from '../../src/data/directory'
import { fromYears } from '../../src/fields/ages'
import { dateInLasVegas, daysAfter, lasVegasTime } from '../../src/fields/lasVegasTime'
import type { Amenity, Area, Category, Listing, Location } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let parks: Category
let playgrounds: Category
let healthcare: Category
let splashPad: Amenity
let henderson: Area
let east: Area
let inHenderson: Location
let inEast: Location

const clear = async () => {
  await clearCollection(payload, 'payload-jobs')
  await clearCollection(payload, 'listings')
  await payload.delete({ collection: 'categories', where: { parent: { exists: true } } })
  for (const collection of ['categories', 'amenities', 'locations', 'areas'] as const)
    await clearCollection(payload, collection)
}

beforeAll(async () => {
  payload = await getTestPayload()
})
afterAll(async () => {
  await clear()
  await payload.destroy()
})
beforeEach(async () => {
  await clear()
  splashPad = await payload.create({
    collection: 'amenities',
    data: { name: 'Splash pad', slug: 'splash-pad' },
  })
  parks = await payload.create({
    collection: 'categories',
    data: { name: 'Parks', slug: 'parks', directories: 'outings', amenities: [splashPad.id] },
  })
  playgrounds = await payload.create({
    collection: 'categories',
    data: { name: 'Playgrounds', slug: 'playgrounds', directories: 'outings', parent: parks.id },
  })
  healthcare = await payload.create({
    collection: 'categories',
    data: { name: 'Healthcare', slug: 'healthcare', directories: 'family' },
  })
  henderson = await payload.create({
    collection: 'areas',
    data: { name: 'Henderson', slug: 'henderson' },
  })
  east = await payload.create({ collection: 'areas', data: { name: 'East', slug: 'east' } })
  inHenderson = await payload.create({
    collection: 'locations',
    data: { name: 'Henderson spot', address: '1 Water St', area: henderson.id },
  })
  inEast = await payload.create({
    collection: 'locations',
    data: { name: 'East spot', address: '2 Main St', area: east.id },
  })
})

type Data = Partial<Omit<Listing, 'id' | 'createdAt' | 'updatedAt' | 'ageRange'>> & {
  ages?: { min: number; max: number }
}

/** A published Place in Parks in Henderson for all ages, unless told otherwise. */
const listing = ({ ages = { min: 0, max: 18 }, ...data }: Data) =>
  payload.create({
    collection: 'listings',
    depth: 0,
    data: {
      kind: 'place',
      ageRange: fromYears(ages),
      costTier: 'paid',
      source: { kind: 'hand-entered' },
      categories: [parks.id],
      locations: [inHenderson.id],
      _status: 'published',
      ...data,
    } as Listing,
  })

const service = (data: Data) => listing({ kind: 'service', locations: [], ...data })

/** The titles a Directory shows for a query string, on one page. */
const titles = async (
  path: Directory,
  query: string,
  { locale = 'en' as const, page = 1 }: { locale?: 'en' | 'es'; page?: number } = {},
) => {
  const params = new URLSearchParams(query)
  const parsed: Query = {}
  for (const key of params.keys()) parsed[key] = params.getAll(key)
  const result = await searchDirectory(locale, path, readFilters(parsed), page)
  return result.items.map((item) => item.title)
}

describe('placement', () => {
  it('shows each Listing in the Directories its Categories or override place it', async () => {
    await listing({ title: 'Park' })
    await service({ title: 'Clinic', categories: [healthcare.id] })
    await listing({ title: 'Both', categories: [parks.id, healthcare.id] })
    await service({ title: 'Moved', categories: [healthcare.id], directoryOverride: 'outings' })

    expect(await titles('/things-to-do', '')).toEqual(['Both', 'Moved', 'Park'])
    expect(await titles('/resources', '')).toEqual(['Both', 'Clinic'])
  })

  it('shows a Listing once when several Categories match', async () => {
    await listing({ title: 'Park', categories: [parks.id, playgrounds.id] })
    expect(await titles('/things-to-do', 'category=parks')).toEqual(['Park'])
  })

  it('includes upcoming Events, and leaves out ended ones', async () => {
    const at = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString()
    const event = (title: string, from: number, to: number) =>
      listing({ title, kind: 'event', startsAt: at(from), endsAt: at(to), locations: [] })
    await event('Splash Day', 24, 26)
    await event('Gone', -50, -48)
    expect(await titles('/things-to-do', 'category=parks')).toEqual(['Splash Day'])
  })
})

describe('the Category filter', () => {
  it('includes the children of a parent, and only the child for a child', async () => {
    await listing({ title: 'Park' })
    await listing({ title: 'Playground', categories: [playgrounds.id] })
    expect(await titles('/things-to-do', 'category=parks')).toEqual(['Park', 'Playground'])
    expect(await titles('/things-to-do', 'category=playgrounds')).toEqual(['Playground'])
  })

  it('offers only the Amenities of the chosen Category and its family', async () => {
    const filters = readFilters({ category: 'healthcare' })
    expect((await searchDirectory('en', '/resources', filters)).amenities).toEqual([])
    const park = readFilters({ category: 'playgrounds' })
    expect((await searchDirectory('en', '/things-to-do', park)).amenities).toEqual([
      { slug: 'splash-pad', name: 'Splash pad' },
    ])
  })
})

describe('the Area filter', () => {
  it('matches Listings there, and Valley-wide ones under every Area', async () => {
    await listing({ title: 'Henderson Park' })
    await listing({ title: 'East Park', locations: [inEast.id] })
    await service({ title: 'Valley Help', categories: [parks.id] })
    expect(await titles('/things-to-do', 'area=henderson')).toEqual([
      'Henderson Park',
      'Valley Help',
    ])
    expect(await titles('/things-to-do', 'area=east')).toEqual(['East Park', 'Valley Help'])
  })
})

describe('ages', () => {
  it('matches an Age Group by overlap with the range in months', async () => {
    await listing({ title: 'Babies', ages: { min: 0, max: 0 } })
    await listing({ title: 'Kids', ages: { min: 5, max: 9 } })
    await listing({ title: 'Teens', ages: { min: 13, max: 17 } })
    expect(await titles('/things-to-do', 'age=baby')).toEqual(['Babies'])
    expect(await titles('/things-to-do', 'age=elementary')).toEqual(['Kids'])
    // 5–9 ends at 9 years 11 months, just before the tween years.
    expect(await titles('/things-to-do', 'age=tween')).toEqual([])
    expect(await titles('/things-to-do', 'age=teen')).toEqual(['Teens'])
  })

  it('matches Preschool and Elementary against an 8–12 Listing as each Directory expects', async () => {
    await listing({ title: 'Outing', ages: { min: 8, max: 12 } })
    await service({ title: 'Tutoring', ages: { min: 8, max: 12 }, categories: [healthcare.id] })
    // Things to Do needs every child to fit; Family Resources is happy with one.
    expect(await titles('/things-to-do', 'age=preschool&age=elementary')).toEqual([])
    expect(await titles('/resources', 'age=preschool&age=elementary')).toEqual(['Tutoring'])
    expect(await titles('/things-to-do', 'age=preschool&age=elementary&match=any')).toEqual([
      'Outing',
    ])
    expect(await titles('/resources', 'age=preschool&age=elementary&match=all')).toEqual([])
    expect(await titles('/things-to-do', 'age=elementary')).toEqual(['Outing'])
    expect(await titles('/resources', 'age=preschool')).toEqual([])
  })
})

describe('links to filtered views', () => {
  it('ignores numeric ages in old links and retains named groups', () => {
    const filters = readFilters({ age: ['9', 'teen', '3', 'teen'], free: '1' })
    expect(browseLink('/resources', filters).query).toEqual({ age: ['teen'], free: '1' })
    expect(readFilters({ age: '9' }).age).toEqual([])
  })

  it('leave out the age match unless it changes the results', () => {
    const query = (path: Directory, filters: Query) => browseLink(path, readFilters(filters)).query
    expect(query('/things-to-do', { category: 'parks', match: 'all' })).toEqual({
      category: 'parks',
    })
    expect(query('/things-to-do', { age: 'preschool', match: 'any' })).toEqual({
      age: ['preschool'],
    })
    expect(query('/resources', { age: ['preschool', 'elementary'], match: 'any' })).toEqual({
      age: ['preschool', 'elementary'],
    })
    expect(query('/resources', { age: ['preschool', 'elementary'], match: 'all' })).toEqual({
      age: ['preschool', 'elementary'],
      match: 'all',
    })
  })
})

describe('Amenities and seasons', () => {
  const summer = { startMonth: 5, startDay: 1, endMonth: 9, endDay: 30 }

  beforeEach(async () => {
    await listing({
      title: 'Sunset Park',
      description: 'A lake and a splash pad for kids.',
      amenities: [{ amenity: splashPad.id, season: summer }],
    })
  })

  it('finds the Place for its Amenity by filter or by keyword', async () => {
    await listing({ title: 'Dry Park' })
    expect(await titles('/things-to-do', 'amenity=splash-pad')).toEqual(['Sunset Park'])
    expect(await titles('/things-to-do', 'q=splash+pad')).toEqual(['Sunset Park'])
  })

  it('checks the Amenity’s season on a date, and keeps the Place for other searches', async () => {
    expect(await titles('/things-to-do', 'amenity=splash-pad&date=2026-07-04')).toEqual([
      'Sunset Park',
    ])
    expect(await titles('/things-to-do', 'amenity=splash-pad&date=2026-12-24')).toEqual([])
    expect(await titles('/things-to-do', 'q=splash+pad&date=2026-12-24')).toEqual([])
    expect(await titles('/things-to-do', 'q=lake&date=2026-12-24')).toEqual(['Sunset Park'])
    expect(await titles('/things-to-do', 'q=splash&date=2026-12-24')).toEqual([])
    expect(await titles('/things-to-do', 'date=2026-12-24')).toEqual(['Sunset Park'])
  })

  it('checks the Place’s own season, including one that spans New Year', async () => {
    await listing({
      title: 'Ice Rink',
      season: { startMonth: 11, startDay: 15, endMonth: 2, endDay: 28 },
    })
    expect(await titles('/things-to-do', 'date=2026-12-24')).toEqual(['Ice Rink', 'Sunset Park'])
    expect(await titles('/things-to-do', 'date=2027-01-10')).toEqual(['Ice Rink', 'Sunset Park'])
    expect(await titles('/things-to-do', 'date=2026-07-04')).toEqual(['Sunset Park'])
  })

  it('never uses daily hours to leave a Place out', async () => {
    await listing({ title: 'Night Park', hours: 'Closed every day' })
    expect(await titles('/things-to-do', 'date=2026-07-04')).toContain('Night Park')
  })
})

describe('the other filters', () => {
  it('matches Free and keywords, and combines filters', async () => {
    await listing({ title: 'Free Park', costTier: 'free' })
    await listing({ title: 'Paid Park', description: 'Bring a swimsuit' })
    await listing({ title: 'Free East Park', costTier: 'free', locations: [inEast.id] })
    expect(await titles('/things-to-do', 'free=1')).toEqual(['Free East Park', 'Free Park'])
    expect(await titles('/things-to-do', 'q=swimming')).toEqual(['Paid Park'])
    expect(await titles('/things-to-do', 'free=1&area=east')).toEqual(['Free East Park'])
  })
})

describe('results', () => {
  it(`pages ${directoryPageSize} at a time, in title order`, async () => {
    for (let i = directoryPageSize + 1; i > 0; i--)
      await listing({ title: `Park ${String(i).padStart(2, '0')}` })
    const first = await titles('/things-to-do', '')
    expect(first).toHaveLength(directoryPageSize)
    expect(first[0]).toBe('Park 01')
    expect(await titles('/things-to-do', '', { page: 2 })).toEqual([
      `Park ${directoryPageSize + 1}`,
    ])
    // A page past the end shows the last page.
    expect(await titles('/things-to-do', '', { page: 9 })).toEqual([
      `Park ${directoryPageSize + 1}`,
    ])
  })

  it('sorts by the title in each language', async () => {
    for (const [en, es] of [
      ['Aquarium', 'Zoológico marino'],
      ['Zoo', 'Árboles'],
      ['Museum', 'Museo'],
    ]) {
      const { id } = await listing({ title: en })
      await payload.update({ collection: 'listings', id, locale: 'es', data: { title: es } })
    }
    expect(await titles('/things-to-do', '')).toEqual(['Aquarium', 'Museum', 'Zoo'])
    expect(await titles('/things-to-do', '', { locale: 'es' })).toEqual([
      'Árboles',
      'Museo',
      'Zoológico marino',
    ])
  })
})

it('groups Category matches across Directories, counting parent and child matches once', async () => {
  await listing({ title: 'Both', categories: [parks.id, playgrounds.id] })
  await service({ title: 'Help', categories: [playgrounds.id], directoryOverride: 'family' })
  const at = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString()
  for (const [title, hour] of [
    ['Later', 48],
    ['Soon', 24],
    ['Past', -48],
  ] as const)
    await listing({ kind: 'event', title, startsAt: at(hour), endsAt: at(hour + 1), locations: [] })
  const result = await searchCategory('en', 'parks', readFilters({}))
  expect(result.total).toBe(4)
  expect(result.groups.map((g) => g.preview.map((l) => l.title))).toEqual([
    ['Both'],
    ['Help'],
    ['Soon', 'Later'],
  ])
  const child = await searchCategory('en', 'playgrounds', readFilters({ amenity: 'splash-pad' }))
  expect(child.groups.map((g) => g.listings.length)).toEqual([0, 0])
  expect(child.amenities.map((a) => a.slug)).toEqual(['splash-pad'])
})

it('previews three verified Places ahead of unverified ones without changing tab order', async () => {
  await listing({
    title: 'A',
    source: {
      kind: 'collected',
      collector: 'parks',
      sourceId: '1',
      url: 'https://example.com/parks/1',
    },
  })
  for (const title of ['D', 'C', 'B']) await listing({ title })
  const { groups } = await searchCategory('en', 'parks', readFilters({}))
  expect(groups[0].preview.map((l) => l.title)).toEqual(['B', 'C', 'D'])
  expect(groups[0].listings.map((l) => l.title)).toEqual(['A', 'B', 'C', 'D'])
})

describe('an Area page', () => {
  const area = (query: Query = {}, page = 1, locale: 'en' | 'es' = 'en') =>
    searchArea(locale, 'henderson', readFilters(query), page)
  const names = (listings: { title: string }[]) => listings.map((l) => l.title)

  /** A Special Event in Henderson, starting this many days from now, for an hour. */
  const event = (title: string, days: number, data: Data = {}) => {
    const start = Date.now() + days * 86_400_000
    return listing({
      title,
      kind: 'event',
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + 3_600_000).toISOString(),
      ...data,
    })
  }

  it('lists its own Places and Services from both Directories, and Valley-wide ones apart', async () => {
    await listing({ title: 'Park' })
    await service({
      title: 'Clinic',
      categories: [healthcare.id],
      locations: [inEast.id, inHenderson.id],
    })
    await listing({ title: 'East Park', locations: [inEast.id] })
    await service({ title: 'Hotline', categories: [healthcare.id] })
    await service({ title: 'Draft', _status: 'draft' })

    const result = await area()
    expect(names(result.items)).toEqual(['Clinic', 'Park'])
    expect(names(result.valleyWide)).toEqual(['Hotline'])
  })

  it('shows only visible, upcoming Special Events there', async () => {
    await event('Festival', 2)
    await event('On now', -0.01)
    await event('Regular', 1, { eventKind: 'regular' })
    await event('Hidden', 1, { overrides: { hidden: true } })
    await event('Draft', 1, { _status: 'draft' })
    await event('Past', -2)
    await event('Too far off', 15)
    await event('Elsewhere', 1, { locations: [inEast.id] })
    await event('Online', 1, { locations: [] })

    expect(names((await area()).events)).toEqual(['On now', 'Festival'])
  })

  it('stops at the six soonest Events, and at 14 calendar days', async () => {
    const day = (offset: number, time: string) =>
      lasVegasTime(daysAfter(dateInLasVegas(new Date()), offset), time).toISOString()
    const at = (title: string, offset: number, time: string) =>
      event(title, 1, { startsAt: day(offset, time), endsAt: day(offset + 1, time) })
    await at('Day 14', 14, '00:00')
    await at('Day 13', 13, '23:30')
    expect(names((await area()).events)).toEqual(['Day 13'])

    for (const i of [7, 6, 5, 4, 3, 2]) await event(`Event ${i}`, i)
    expect(names((await area()).events)).toEqual([2, 3, 4, 5, 6, 7].map((i) => `Event ${i}`))
  })

  it('applies the Age Group and Free filters to every section', async () => {
    const teens = { ages: { min: 13, max: 17 } }
    const free = { costTier: 'free' as const }
    await listing({ title: 'Free teen spot', ...teens, ...free })
    await listing({ title: 'Paid teen spot', ...teens })
    await service({ title: 'Free teen line', ...teens, ...free })
    await service({ title: 'Kids line', ages: { min: 5, max: 9 }, ...free })
    await event('Free teen night', 1, { ...teens, ...free })
    await event('Paid teen night', 2, teens)

    const result = await area({ age: 'teen', free: '1' })
    expect(names(result.items)).toEqual(['Free teen spot'])
    expect(names(result.valleyWide)).toEqual(['Free teen line'])
    expect(names(result.events)).toEqual(['Free teen night'])

    const none = await area({ age: 'baby' })
    expect(none).toMatchObject({ items: [], hasListings: true })
  })

  it('pages the Listings there, and tells an empty Area from an unmatched filter', async () => {
    expect(await area()).toMatchObject({ items: [], hasListings: false, page: 1, pages: 1 })
    for (let i = 1; i <= directoryPageSize + 1; i++)
      await listing({ title: `Park ${String(i).padStart(2, '0')}` })
    expect((await area()).items).toHaveLength(directoryPageSize)
    expect(await area({}, 2)).toMatchObject({ items: [{ title: 'Park 25' }], page: 2, pages: 2 })
  })
})
