import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { getEventsBetween, getResourceDirectory } from '../../src/data/browse'
import { getEvent } from '../../src/data/events'
import { getResource } from '../../src/data/resources'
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

const resource = (overrides: Partial<Listing> = {}) =>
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

describe('getResource', () => {
  it('returns a published Resource with its Category and Locations', async () => {
    await resource({ schedule: 'Daily, 6am to 11pm', priceNote: 'Free entry' })

    expect(await getResource('cornerstone-park', 'en')).toEqual({
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      free: true,
      priceNote: 'Free entry',
      schedule: 'Daily, 6am to 11pm',
      translationStatus: 'not-translated',
      category: { name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
      locations: [{ id: library.id, name: 'Green Valley Library', area: 'Henderson' }],
    })
  })

  it('falls back to English in Spanish for a Not translated Resource', async () => {
    await resource()

    expect(await getResource('cornerstone-park', 'es')).toMatchObject({
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      translationStatus: 'not-translated',
      category: { name: 'Parques y áreas de juego', slug: 'parks-playgrounds' },
    })
  })

  it('never returns a draft', async () => {
    await resource({ title: 'Splash Pad', slug: 'splash-pad', _status: 'draft' })

    expect(await getResourceDirectory('en')).toEqual([])
    expect(await getResource('splash-pad', 'en')).toBeNull()
    expect(await getResource('splash-pad', 'es')).toBeNull()
  })

  it('returns null for an unknown slug', async () => {
    expect(await getResource('nowhere', 'en')).toBeNull()
  })
})

describe('getEvent', () => {
  it('returns a published Event with its Location, Area and Organization', async () => {
    await event()

    expect(await getEvent('baby-storytime-2026-12-03', 'en')).toEqual({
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
  const doc = await resource({ kind: 'place', hours: 'Daily' })
  expect((await getResource(doc.slug, 'en'))?.schedule).toBeNull()
})
