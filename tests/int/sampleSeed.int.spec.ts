import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { seedReference } from '../../src/seed/reference'
import {
  sampleEvents,
  sampleLocations,
  sampleOrganizations,
  sampleResources,
  seedSample,
} from '../../src/seed/sample'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
})

afterAll(async () => {
  await clearCollection(payload, 'payload-jobs')
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await payload.destroy()
})

beforeEach(async () => {
  await clearCollection(payload, 'payload-jobs')
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'areas')
  await clearCollection(payload, 'categories')
  await clearCollection(payload, 'amenities')
  await seedReference(payload)
})

describe('the sample seed', () => {
  it('queues no automatic translation, so its Translation Statuses stay as seeded', async () => {
    await seedSample(payload)

    const jobs = await payload.find({
      collection: 'payload-jobs',
      where: { taskSlug: { equals: 'translateListing' } },
    })
    expect(jobs.totalDocs).toBe(0)
  })

  it('loads Organizations, with Spanish descriptions where given', async () => {
    await seedSample(payload)

    const spanish = await payload.find({
      collection: 'organizations',
      pagination: false,
      locale: 'es',
      fallbackLocale: false,
    })
    expect(spanish.docs.map((doc) => doc.name).sort()).toEqual(
      sampleOrganizations.map((org) => org.name).sort(),
    )
    const library = spanish.docs.find((doc) => doc.name.startsWith('Las Vegas-Clark County'))
    expect(library?.description).toMatch(/Bibliotecas/)
  })

  it('loads Locations across several Areas, each with a Directions link', async () => {
    await seedSample(payload)

    const { docs } = await payload.find({ collection: 'locations', pagination: false, depth: 1 })
    expect(docs).toHaveLength(sampleLocations.length)
    const areaSlugs = new Set(
      docs.map((doc) => (typeof doc.area === 'object' ? doc.area.slug : undefined)),
    )
    expect(areaSlugs.size).toBeGreaterThanOrEqual(3)
    expect([...areaSlugs].sort()).toEqual([...new Set(sampleLocations.map((l) => l.area))].sort())
    for (const doc of docs) {
      expect(doc.directions).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/)
    }
  })

  it('loads published Resources covering the edge cases', async () => {
    await seedSample(payload)

    const { docs } = await payload.find({
      collection: 'listings',
      where: { kind: { not_equals: 'event' } },
      pagination: false,
      overrideAccess: false,
      locale: 'es',
      fallbackLocale: false,
    })
    expect(docs).toHaveLength(sampleResources.length)
    expect(sampleResources.length).toBeGreaterThanOrEqual(8)

    expect(docs.some((doc) => doc.valleyWide)).toBe(true)
    expect(docs.some((doc) => !doc.valleyWide)).toBe(true)
    expect(docs.some((doc) => (doc.locations ?? []).length > 1)).toBe(true)
    expect(docs.some(({ ageRange }) => ageRange.min === 0 && ageRange.max === 227)).toBe(true)
    expect(docs.some(({ ageRange }) => ageRange.min > 0 || ageRange.max < 227)).toBe(true)
    expect([...new Set(docs.map((doc) => doc.costTier))].sort()).toEqual(['free', 'paid'])
    // Some have Spanish titles, and some are English only.
    expect(docs.some((doc) => doc.title)).toBe(true)
    expect(docs.some((doc) => !doc.title)).toBe(true)
  })

  it('loads Events covering the edge cases', async () => {
    await seedSample(payload)

    const { docs } = await payload.find({
      collection: 'listings',
      where: { kind: { equals: 'event' } },
      pagination: false,
      depth: 0,
      locale: 'es',
      fallbackLocale: false,
    })
    expect(docs).toHaveLength(sampleEvents.length)
    expect(sampleEvents.length).toBeGreaterThanOrEqual(18)

    expect(docs.some((doc) => doc.valleyWide)).toBe(true)
    expect(docs.some((doc) => !doc.valleyWide)).toBe(true)
    expect([...new Set(docs.map((doc) => doc.eventKind))].sort()).toEqual(['regular', 'special'])
    expect([...new Set(docs.map((doc) => doc.costTier))].sort()).toEqual(['free', 'paid'])
    expect(docs.some((doc) => doc.overrides?.hidden)).toBe(true)
    expect(docs.some((doc) => doc.source?.kind === 'collected')).toBe(true)
    // Repeated titles on the same day get numbered slugs.
    expect(docs.some((doc) => /-\d{4}-\d{2}-\d{2}-2$/.test(doc.slug ?? ''))).toBe(true)
    // Some have Spanish titles, and some are English only.
    expect(docs.some((doc) => doc.title)).toBe(true)
    expect(docs.some((doc) => !doc.title)).toBe(true)
    // Every one is published, starts in the future, and ends after it starts.
    for (const doc of docs) {
      expect(doc._status).toBe('published')
      expect(new Date(doc.startsAt!).getTime()).toBeGreaterThan(Date.now())
      expect(new Date(doc.endsAt!).getTime()).toBeGreaterThan(new Date(doc.startsAt!).getTime())
    }
  })

  it('loads Resources and Events in every Translation Status', async () => {
    await seedSample(payload)

    for (const kind of [{ equals: 'event' }, { not_equals: 'event' }]) {
      const { docs } = await payload.find({
        collection: 'listings',
        where: { kind },
        pagination: false,
        depth: 0,
      })
      expect([...new Set(docs.map((doc) => doc.translationStatus))].sort()).toEqual([
        'automatic',
        'edited',
        'not-translated',
      ])
    }
  })

  it('gives hand-entered Listings a Last Verified date, and collected ones none', async () => {
    await seedSample(payload)

    const { docs } = await payload.find({
      collection: 'listings',
      where: { kind: { equals: 'event' } },
      pagination: false,
      depth: 0,
    })
    for (const doc of docs) {
      expect(Boolean(doc.lastVerified)).toBe(doc.source?.kind === 'hand-entered')
    }
  })
})
