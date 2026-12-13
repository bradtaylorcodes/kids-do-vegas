import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { dateInLasVegas } from '../../src/fields/lasVegasTime'
import { markVerifiedToday } from '../../src/fields/lastVerified'
import type { Event, Resource } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const today = () => dateInLasVegas(new Date())

/** The Las Vegas date a stored Last Verified falls on, or null when there is none. */
const dateOf = (lastVerified: null | string | undefined) =>
  lastVerified ? dateInLasVegas(lastVerified) : null

const createResource = (data: Partial<Resource> = {}) =>
  payload.create({
    collection: 'resources',
    data: {
      title: 'Cornerstone Park',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      category: categoryId,
      _status: 'published',
      ...data,
    } as Resource,
  })

const createEvent = (data: Partial<Event> = {}) =>
  payload.create({
    collection: 'events',
    data: {
      title: 'Baby Storytime',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      _status: 'published',
      ...data,
    } as Event,
  })

/** Backdates a Listing's Last Verified directly in Postgres, as if it was set long ago. */
const backdate = async (table: 'events' | 'resources', id: number, date: string) => {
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
  await clearCollection(payload, 'events')
  await clearCollection(payload, 'resources')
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
    data: { name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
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
    await backdate('resources', resource.id, longAgo)

    const saved = await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { title: 'Cornerstone Park & Lake', lastVerified: '2026-12-01T12:00:00.000Z' },
    })
    expect(saved.lastVerified).toBe(longAgo)

    const draft = await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { title: 'Cornerstone Park (draft)' },
      draft: true,
    })
    expect(draft.lastVerified).toBe(longAgo)
  })

  it('is not changed by saving an Event', async () => {
    const event = await createEvent()
    await backdate('events', event.id, longAgo)

    const saved = await payload.update({
      collection: 'events',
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

  it('is required of a hand-entered Listing by Postgres itself, and refused on a collected one', async () => {
    const resource = await createResource()
    const drizzle = (payload.db as unknown as PostgresAdapter).drizzle

    await expect(
      drizzle.execute(sql`UPDATE resources SET last_verified = NULL WHERE id = ${resource.id}`),
    ).rejects.toThrow()
    await expect(
      drizzle.execute(
        sql`UPDATE resources SET source_kind = 'collected', source_collector = 'x',
          source_source_id = 'y', source_url = 'https://x.org' WHERE id = ${resource.id}`,
      ),
    ).rejects.toThrow()
  })

  it('is today when the Editor takes over a collected Listing by hand', async () => {
    const event = await createEvent({
      source: {
        kind: 'collected',
        collector: 'library-calendar',
        sourceId: 'lvccld-1',
        url: 'https://lvccld.org/events/1',
      },
    })

    const handEntered = await payload.update({
      collection: 'events',
      id: event.id,
      data: { source: { kind: 'hand-entered' } },
    })

    expect(dateOf(handEntered.lastVerified)).toBe(today())
  })
})

describe('Mark verified today', () => {
  it('sets Last Verified to today, for a Resource or an Event', async () => {
    const resource = await createResource()
    const event = await createEvent()
    await backdate('resources', resource.id, longAgo)
    await backdate('events', event.id, longAgo)

    const verifiedResource = await markVerifiedToday({
      payload,
      collection: 'resources',
      id: resource.id,
    })
    const verifiedEvent = await markVerifiedToday({ payload, collection: 'events', id: event.id })

    expect(dateOf(verifiedResource.lastVerified)).toBe(today())
    expect(dateOf(verifiedEvent.lastVerified)).toBe(today())
    const stored = await payload.findByID({ collection: 'resources', id: resource.id })
    expect(dateOf(stored.lastVerified)).toBe(today())
    expect(stored.title).toBe('Cornerstone Park')
  })

  it('leaves unpublished changes unpublished, but shows visitors the new date', async () => {
    const resource = await createResource()
    await backdate('resources', resource.id, longAgo)
    await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { title: 'Cornerstone Park (draft)' },
      draft: true,
    })

    await markVerifiedToday({ payload, collection: 'resources', id: resource.id })

    const published = await payload.findByID({ collection: 'resources', id: resource.id })
    expect(published.title).toBe('Cornerstone Park')
    const visible = await payload.find({
      collection: 'resources',
      where: { id: { equals: resource.id } },
      overrideAccess: false,
    })
    expect(dateOf(visible.docs[0]?.lastVerified)).toBe(today())
    const latest = await payload.findByID({
      collection: 'resources',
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
      markVerifiedToday({ payload, collection: 'events', id: event.id }),
    ).rejects.toMatchObject({ status: 400 })
  })
})

describe('Mark verified today racing an Editor save', () => {
  it('keeps the new date when the save waits on it', async () => {
    await clearCollection(payload, 'users')
    const editor = await payload.create({
      collection: 'users',
      data: { email: 'editor@example.com', password: 'correct-horse-battery', role: 'editor' },
    })
    const resource = await createResource()
    await backdate('resources', resource.id, longAgo)

    // Marking verified is done but not yet committed when the Editor's save starts.
    const transactionID = await payload.db.beginTransaction()
    if (!transactionID) throw new Error('The test database must support transactions')
    const req = await createLocalReq({ user: { ...editor, collection: 'users' } }, payload)
    req.transactionID = transactionID
    await markVerifiedToday({ payload, collection: 'resources', id: resource.id, req })

    const save = payload.update({
      collection: 'resources',
      id: resource.id,
      data: { title: 'Cornerstone Park & Lake' },
    })
    // Give the save time to reach the database before marking verified commits.
    await new Promise((resolve) => setTimeout(resolve, 300))
    await payload.db.commitTransaction(transactionID)
    await save

    const stored = await payload.findByID({ collection: 'resources', id: resource.id })
    expect(stored.title).toBe('Cornerstone Park & Lake')
    expect(dateOf(stored.lastVerified)).toBe(today())
    await clearCollection(payload, 'users')
  })
})
