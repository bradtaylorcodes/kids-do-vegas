import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { browseLink } from '../../src/components/browseLinks'
import type { Directory } from '../../src/data/directories'
import {
  directoryPageSize,
  searchArea,
  searchCategory,
  searchDirectory,
  searchEvents,
  type Query,
} from '../../src/data/listingSearch'
import { fromYears } from '../../src/fields/ages'
import { lasVegasTime } from '../../src/fields/lasVegasTime'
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
  const result = await searchDirectory(locale, path, { ...parsed, page: String(page) })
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
    const clinics = await searchDirectory('en', '/resources', { category: 'healthcare' })
    expect(clinics.amenities).toEqual([])
    const parks = await searchDirectory('en', '/things-to-do', { category: 'playgrounds' })
    expect(parks.amenities).toEqual([{ slug: 'splash-pad', name: 'Splash pad' }])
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
  /** The query a Directory's own links carry when it was opened with this one. */
  const linked = async (path: Directory, query: Query) =>
    browseLink(path, (await searchDirectory('en', path, query)).filters).query

  it('ignores numeric ages in old links and retains named groups', async () => {
    expect(await linked('/resources', { age: ['9', 'teen', '3', 'teen'], free: '1' })).toEqual({
      age: ['teen'],
      free: '1',
    })
    expect(await linked('/resources', { age: '9' })).toEqual({})
  })

  it('take the age default of the Directory they lead to', async () => {
    const { filters } = await searchDirectory('en', '/things-to-do', { age: ['baby', 'teen'] })
    expect(browseLink('/resources', filters).query).toEqual({ age: ['baby', 'teen'] })
  })

  it('leave out the age match unless it changes the results', async () => {
    expect(await linked('/things-to-do', { category: 'parks', match: 'all' })).toEqual({
      category: 'parks',
    })
    expect(await linked('/things-to-do', { age: 'preschool', match: 'any' })).toEqual({
      age: ['preschool'],
    })
    expect(await linked('/resources', { age: ['preschool', 'elementary'], match: 'any' })).toEqual({
      age: ['preschool', 'elementary'],
    })
    expect(await linked('/resources', { age: ['preschool', 'elementary'], match: 'all' })).toEqual({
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
  const result = await searchCategory('en', 'parks', {})
  expect(result.total).toBe(4)
  expect(result.groups.map((g) => g.preview.map((l) => l.title))).toEqual([
    ['Both'],
    ['Help'],
    ['Soon', 'Later'],
  ])
  const child = await searchCategory('en', 'playgrounds', { amenity: 'splash-pad' })
  expect(child.groups.map((g) => g.total)).toEqual([0, 0])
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
  const { groups, selected } = await searchCategory('en', 'parks', { tab: 'places' })
  expect(groups[0].preview.map((l) => l.title)).toEqual(['B', 'C', 'D'])
  expect(selected?.items.map((l) => l.title)).toEqual(['A', 'B', 'C', 'D'])
})

describe('Area pages', () => {
  it('separates local Listings across Directories from Valley-wide help and filters both', async () => {
    await listing({ title: 'Park', costTier: 'free' })
    await listing({ title: 'Far away', locations: [inEast.id] })
    await service({
      title: 'Clinic',
      categories: [healthcare.id],
      locations: [inEast.id, inHenderson.id],
    })
    await service({ title: 'Hotline', costTier: 'free' })
    await service({ title: 'Teen advice', ages: { min: 13, max: 18 }, costTier: 'free' })
    const results = await searchArea('en', 'henderson', {})
    expect(results.local.items.map((l) => l.title)).toEqual(['Clinic', 'Park'])
    expect(results.valley.map((l) => l.title)).toEqual(['Hotline', 'Teen advice'])
    const filtered = await searchArea('en', 'henderson', { age: 'baby', free: '1' })
    expect(filtered.local.items.map((l) => l.title)).toEqual(['Park'])
    expect(filtered.valley.map((l) => l.title)).toEqual(['Hotline'])
  })

  it('takes the first six visible local Specials within two weeks', async () => {
    const at = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString()
    const event = (title: string, hours: number, data: Data = {}) =>
      listing({
        kind: 'event',
        eventKind: 'special',
        title,
        startsAt: at(hours),
        endsAt: at(hours + 1),
        ...data,
      })
    await event('Hidden', 1, { overrides: { hidden: true } })
    await event('Draft', 2, { _status: 'draft' })
    await event('Regular', 3, { eventKind: 'regular' })
    await event('Online', 4, { locations: [] })
    await event('Elsewhere', 5, { locations: [inEast.id] })
    await event('Ended', -2)
    await event('Later', 24 * 15)
    const titles = async () => (await searchArea('en', 'henderson', {})).events.map((e) => e.title)
    expect(await titles()).toEqual([])
    for (let i = 7; i >= 1; i--) await event('Show ' + i, 24 * i)
    expect(await titles()).toEqual(['Show 1', 'Show 2', 'Show 3', 'Show 4', 'Show 5', 'Show 6'])
    await event('Teen night', 24 * 8, { costTier: 'free', ages: { min: 13, max: 18 } })
    await event('Family day', 24 * 9, { costTier: 'free' })
    const filtered = await searchArea('en', 'henderson', { free: '1', age: 'baby' })
    expect(filtered.events.map((e) => e.title)).toEqual(['Family day'])
  })
})

describe('the Events page', () => {
  // A Thursday, so the weekend is the 6th and 7th.
  const now = lasVegasTime('2027-03-04', '09:00')
  const event = (title: string, [from, start]: string[], [to, end]: string[], data: Data = {}) =>
    listing({
      kind: 'event',
      title,
      startsAt: lasVegasTime(from, start).toISOString(),
      endsAt: lasVegasTime(to, end).toISOString(),
      ...data,
    })
  const found = async (query: Query) =>
    (await searchEvents('en', query, now)).items.map((e) => e.title)

  it('shows an Event on every day it runs', async () => {
    await event('Exhibit', ['2027-03-01', '10:00'], ['2027-03-04', '17:00'])
    await event('Festival', ['2027-03-05', '10:00'], ['2027-03-07', '17:00'])
    await event('Next month', ['2027-04-01', '10:00'], ['2027-04-01', '11:00'])

    expect(await found({})).toEqual(['Exhibit', 'Festival', 'Next month'])
    expect(await found({ day: 'week' })).toEqual(['Exhibit', 'Festival'])
    expect(await found({ day: 'weekend' })).toEqual(['Festival'])
    expect(await found({ day: '2027-03-04' })).toEqual(['Exhibit'])
    expect(await found({ day: '2027-03-06' })).toEqual(['Festival'])
  })

  it('ends an Event that stops at midnight on the day before', async () => {
    await event('Late show', ['2027-03-05', '19:00'], ['2027-03-06', '00:00'])
    await event('At midnight', ['2027-03-06', '00:00'], ['2027-03-06', '00:00'])

    expect(await found({ day: '2027-03-05' })).toEqual(['Late show'])
    expect(await found({ day: '2027-03-06' })).toEqual(['At midnight'])
  })

  it('ignores filters the page has no control for', async () => {
    await event('Park day', ['2027-03-05', '10:00'], ['2027-03-05', '11:00'])
    const query = {
      category: 'healthcare',
      amenity: 'splash-pad',
      date: '2027-03-20',
      day: '2026-01-01',
    }
    const { items, filters } = await searchEvents(
      'en',
      { ...query, free: '0', area: 'henderson' },
      now,
    )
    expect(items.map((e) => e.title)).toEqual(['Park day'])
    expect(browseLink('/events', filters).query).toEqual({ area: 'henderson' })
  })
})
