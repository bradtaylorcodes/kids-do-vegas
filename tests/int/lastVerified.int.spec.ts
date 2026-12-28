import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { dateInLasVegas } from '../../src/fields/lasVegasTime'
import { markVerifiedToday } from '../../src/fields/lastVerified'
import type { Listing } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const today = () => dateInLasVegas(new Date())

/** The Las Vegas date a stored Last Verified falls on, or null when there is none. */
const dateOf = (lastVerified: null | string | undefined) =>
  lastVerified ? dateInLasVegas(lastVerified) : null

const createResource = (data: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      title: 'Cornerstone Park',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      kind: 'service',
      categories: [categoryId],
      _status: 'published',
      ...data,
    } as Listing,
  })

const createEvent = (data: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      kind: 'event',
      title: 'Baby Storytime',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      _status: 'published',
      ...data,
    } as Listing,
  })

/** Backdates a Listing's Last Verified directly in Postgres, as if it was set long ago. */
const backdate = async (table: 'listings', id: number, date: string) => {
  const drizzle = (payload.db as unknown as PostgresAdapter).drizzle
  await drizzle.execute(
    sql`UPDATE ${sql.identifier(table)} SET last_verified = ${date} WHERE id = ${id}`,
  )
  await drizzle.execute(
    sql`UPDATE ${sql.identifier(`_${table}_v`)} SET version_last_verified = ${date} WHERE parent_id = ${id}`,
  )
}

const longAgo = '2025-03-14T12:00:00.000Z'

const clearAll = async () => {
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'categories')
}

beforeAll(async () => {
  payload = await getTestPayload()
})

afterAll(async () => {
  await clearAll()
  await payload.destroy()
})

beforeEach(async () => {
  await clearAll()
  const parks = await payload.create({
    collection: 'categories',
    data: { directories: 'outings', name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
  })
  categoryId = parks.id
})

describe('Last Verified', () => {
  it('is the creation date for a new hand-entered Resource or Event', async () => {
    const resource = await createResource()
    const event = await createEvent()

    expect(dateOf(resource.lastVerified)).toBe(today())
    expect(dateOf(event.lastVerified)).toBe(today())
  })

  it('is not changed by saving the Listing, even when the save sends another date', async () => {
    const resource = await createResource()
    await backdate('listings', resource.id, longAgo)

    const saved = await payload.update({
      collection: 'listings',
      id: resource.id,
      data: { title: 'Cornerstone Park & Lake', lastVerified: '2026-12-01T12:00:00.000Z' },
    })
    expect(saved.lastVerified).toBe(longAgo)

    const draft = await payload.update({
      collection: 'listings',
      id: resource.id,
      data: { title: 'Cornerstone Park (draft)' },
      draft: true,
    })
    expect(draft.lastVerified).toBe(longAgo)
  })

  it('is not changed by saving an Event', async () => {
    const event = await createEvent()
    await backdate('listings', event.id, longAgo)

    const saved = await payload.update({
      collection: 'listings',
      id: event.id,
      data: { costTier: 'paid' },
    })
    expect(saved.lastVerified).toBe(longAgo)
  })

  it('is empty for a collected Listing', async () => {
    const event = await createEvent({
      source: {
        kind: 'collected',
        collector: 'library-calendar',
        sourceId: 'lvccld-1',
        url: 'https://lvccld.org/events/1',
      },
    })
    expect(event.lastVerified).toBeNull()
  })
})

describe('Mark verified today', () => {
  it('gives a researched Listing its first date, which later saves keep', async () => {
    const { id, lastVerified } = await createResource({
      source: {
        kind: 'researched',
        sourceId: 'trial/Cornerstone Park',
        checkedOn: longAgo,
        checkedAgainst: 'official-website',
      },
    })
    expect(lastVerified).toBeNull()
    const saved = await payload.update({ collection: 'listings', id, data: { costTier: 'paid' } })
    expect(saved.lastVerified).toBeNull()

    const verified = await markVerifiedToday({ payload, collection: 'listings', id })
    expect(dateOf(verified.lastVerified)).toBe(today())
    expect(verified.source.checkedOn).toBe(longAgo)
  })

  it('sets Last Verified to today, for a Resource or an Event', async () => {
    const resource = await createResource()
    const event = await createEvent()
    await backdate('listings', resource.id, longAgo)
    await backdate('listings', event.id, longAgo)

    const verifiedResource = await markVerifiedToday({
      payload,
      collection: 'listings',
      id: resource.id,
    })
    const verifiedEvent = await markVerifiedToday({ payload, collection: 'listings', id: event.id })

    expect(dateOf(verifiedResource.lastVerified)).toBe(today())
    expect(dateOf(verifiedEvent.lastVerified)).toBe(today())
    const stored = await payload.findByID({ collection: 'listings', id: resource.id })
    expect(dateOf(stored.lastVerified)).toBe(today())
    expect(stored.title).toBe('Cornerstone Park')
  })

  it('leaves unpublished changes unpublished, and dates the draft', async () => {
    const resource = await createResource()
    await backdate('listings', resource.id, longAgo)
    await payload.update({
      collection: 'listings',
      id: resource.id,
      data: { title: 'Cornerstone Park (draft)' },
      draft: true,
    })

    await markVerifiedToday({ payload, collection: 'listings', id: resource.id })

    const published = await payload.findByID({ collection: 'listings', id: resource.id })
    expect(published.title).toBe('Cornerstone Park')
    const latest = await payload.findByID({
      collection: 'listings',
      id: resource.id,
      draft: true,
    })
    expect(latest.title).toBe('Cornerstone Park (draft)')
    expect(dateOf(latest.lastVerified)).toBe(today())
  })

  it('refuses a collected Listing', async () => {
    const event = await createEvent({
      source: {
        kind: 'collected',
        collector: 'library-calendar',
        sourceId: 'lvccld-1',
        url: 'https://lvccld.org/events/1',
      },
    })

    await expect(
      markVerifiedToday({ payload, collection: 'listings', id: event.id }),
    ).rejects.toMatchObject({ status: 400 })
  })
})
