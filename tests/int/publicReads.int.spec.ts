import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  getEventsBetween,
  getDirectoryListings,
  getHomeEvents,
  getListingLinks,
} from '../../src/data/browse'
import { getEvent, getEventsAtLocations } from '../../src/data/events'
import { getListingDetail } from '../../src/data/details'
import type { Category, Listing, Location, Organization } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

// Outside a Next request there is no cache, so these read Payload directly: what they show is
// what the access rules let visitors see.

let payload: Payload
let parks: Category
let library: Location
let district: Organization

const clearAll = async () => {
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'categories')
  await clearCollection(payload, 'areas')
}

const listing = (overrides: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      title: 'Cornerstone Park',
      slug: 'cornerstone-park',
      description: 'A big park with a lake.',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      kind: 'service',
      categories: [parks.id],
      locations: [library.id],
      source: { kind: 'hand-entered' },
      _status: 'published',
      ...overrides,
    } as Listing,
    draft: overrides._status === 'draft',
    locale: 'en',
  })

const event = (overrides: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      kind: 'event',
      title: 'Baby Storytime',
      description: 'Songs and stories for babies.',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      locations: [library.id],
      organization: district.id,
      source: { kind: 'hand-entered' },
      _status: 'published',
      ...overrides,
    } as Listing,
    draft: overrides._status === 'draft',
    locale: 'en',
  })

beforeAll(async () => {
  payload = await getTestPayload()
})

afterAll(async () => {
  await clearAll()
  await payload.destroy()
})

beforeEach(async () => {
  await clearAll()
  parks = await payload.create({
    collection: 'categories',
    data: { directories: 'outings', name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
    locale: 'en',
  })
  await payload.update({
    collection: 'categories',
    id: parks.id,
    data: { name: 'Parques y áreas de juego' },
    locale: 'es',
  })
  const henderson = await payload.create({
    collection: 'areas',
    data: { name: 'Henderson', slug: 'henderson' },
  })
  library = await payload.create({
    collection: 'locations',
    data: {
      name: 'Green Valley Library',
      address: '2797 N Green Valley Pkwy, Henderson, NV 89014',
      area: henderson.id,
    },
  })
  district = await payload.create({
    collection: 'organizations',
    data: { name: 'Henderson Libraries' },
  })
})

describe('getListingDetail', () => {
  it('returns a published Service with its Category and Locations', async () => {
    await listing({ schedule: 'Daily, 6am to 11pm', priceNote: 'Free entry' })

    expect(await getListingDetail('service', 'cornerstone-park', 'en')).toMatchObject({
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      free: true,
      priceNote: 'Free entry',
      schedule: 'Daily, 6am to 11pm',
      translationStatus: 'not-translated',
      categories: [{ name: 'Parks & Playgrounds', slug: 'parks-playgrounds' }],
      locations: [{ id: library.id, name: 'Green Valley Library', area: 'Henderson' }],
    })
  })

  it('falls back to English in Spanish for a Not translated Service', async () => {
    await listing()

    expect(await getListingDetail('service', 'cornerstone-park', 'es')).toMatchObject({
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      translationStatus: 'not-translated',
      categories: [{ name: 'Parques y áreas de juego', slug: 'parks-playgrounds' }],
    })
  })

  it('never returns a draft', async () => {
    await listing({ title: 'Splash Pad', slug: 'splash-pad', _status: 'draft' })

    expect(await getDirectoryListings('en')).toEqual([])
    expect(await getListingDetail('service', 'splash-pad', 'en')).toBeNull()
    expect(await getListingDetail('service', 'splash-pad', 'es')).toBeNull()
  })

  it('returns null for an unknown slug', async () => {
    expect(await getListingDetail('service', 'nowhere', 'en')).toBeNull()
  })
})

describe('getListingLinks', () => {
  it('returns published Places and Services, without drafts or Events', async () => {
    await listing()
    await listing({ kind: 'place', title: 'Splash Pad', slug: 'splash-pad' })
    await listing({ title: 'Swim Club', slug: 'swim-club', _status: 'draft' })
    await event()

    expect(await getListingLinks()).toEqual([
      { kind: 'service', slug: 'cornerstone-park' },
      { kind: 'place', slug: 'splash-pad' },
    ])
  })
})

describe('getEvent', () => {
  it('returns a published Event with its Location, Area and Organization', async () => {
    const doc = await event()

    expect(await getEvent('baby-storytime-2026-12-03', 'en')).toEqual({
      id: doc.id,
      title: 'Baby Storytime',
      description: 'Songs and stories for babies.',
      free: true,
      priceNote: null,
      translationStatus: 'not-translated',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      location: { id: library.id, name: 'Green Valley Library', area: 'Henderson' },
      organization: 'Henderson Libraries',
    })
  })

  it('returns a Valley-wide Event with no Location', async () => {
    await event({ locations: [] })

    expect(await getEvent('baby-storytime-2026-12-03', 'en')).toMatchObject({ location: null })
  })

  it('never returns a Hidden Event', async () => {
    await event({ overrides: { hidden: true } })

    expect(await getEvent('baby-storytime-2026-12-03', 'en')).toBeNull()
    expect(await getEvent('baby-storytime-2026-12-03', 'es')).toBeNull()
    expect(await getEventsBetween('en', '2026-12-03T08:00:00Z', '2026-12-04T08:00:00Z')).toEqual([])
  })

  it('never returns a draft', async () => {
    await event({ _status: 'draft' })

    expect(await getEvent('baby-storytime-2026-12-03', 'en')).toBeNull()
  })
})

it('does not expose Place hours as a Service schedule', async () => {
  const doc = await listing({ kind: 'place', hours: 'Daily' })
  expect((await getListingDetail('place', doc.slug, 'en'))?.schedule).toBeNull()
})

describe('getHomeEvents', () => {
  it('keeps only live or upcoming Specials starting on the seven Las Vegas dates', async () => {
    // December 3 at 10am in Las Vegas. Midnight here is 08:00 UTC.
    const now = new Date('2026-12-03T18:00:00Z')
    const add = (
      title: string,
      startsAt: string,
      endsAt: string,
      eventKind: Listing['eventKind'] = 'special',
    ) => event({ title, startsAt, endsAt, eventKind })
    await add('Overnight', '2026-12-03T07:59:00Z', '2026-12-03T19:00:00Z')
    await add('Ended', '2026-12-03T12:00:00Z', now.toISOString())
    await add('Storytime', '2026-12-03T17:00:00Z', '2026-12-03T19:00:00Z', 'regular')
    await add('Opening day', '2026-12-03T08:00:00Z', '2026-12-03T20:00:00Z')
    await add('Concert', '2026-12-03T21:00:00Z', '2026-12-03T22:00:00Z')
    await add('Night sky', '2026-12-10T07:59:00Z', '2026-12-10T09:00:00Z')
    await add('Next week', '2026-12-10T08:00:00Z', '2026-12-10T10:00:00Z')
    const picks = async (limit: number) =>
      (await getHomeEvents('en', limit, now)).map((event) => event.title)
    expect(await picks(2)).toEqual(['Opening day', 'Night sky'])
    expect(await picks(4)).toEqual(['Opening day', 'Concert', 'Night sky'])
  })
})

describe('getEventsAtLocations', () => {
  it('returns the soonest ten visible Events across the selected Locations, including Regular and Special', async () => {
    const second = await payload.create({
      collection: 'locations',
      data: {
        name: 'Second branch',
        address: '10 Main St',
        area: typeof library.area === 'number' ? library.area : library.area.id,
      },
    })
    const time = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString()
    const occurrence = (hours: number, overrides: Partial<Listing> = {}) =>
      event({
        title: 'Session ' + hours,
        startsAt: time(hours),
        endsAt: time(hours + 1),
        ...overrides,
      })
    await occurrence(-3)
    await occurrence(1, { overrides: { hidden: true } })
    await occurrence(2, { _status: 'draft' })
    await occurrence(3, { locations: [] })
    for (let i = 15; i >= 4; i--)
      await occurrence(i, {
        locations: [i % 2 ? library.id : second.id],
        eventKind: i % 2 ? 'regular' : 'special',
      })
    const events = await getEventsAtLocations([library.id, second.id], 'en')
    expect(events.map((e) => e.title)).toEqual(
      Array.from({ length: 10 }, (_, i) => 'Session ' + (4 + i)),
    )
    expect((await getEventsAtLocations([library.id], 'en')).map((e) => e.title)).toEqual(
      [5, 7, 9, 11, 13, 15].map((i) => 'Session ' + i),
    )
    expect(await getEventsAtLocations([], 'en')).toEqual([])
  })
})
