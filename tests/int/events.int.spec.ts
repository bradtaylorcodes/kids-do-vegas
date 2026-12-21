import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Listing, Location } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let editor: TypedUser
let library: Location
let museum: Location

const asEditor = () => ({ user: editor, overrideAccess: false })

type EventData = Partial<Omit<Listing, 'id' | 'createdAt' | 'updatedAt'>>

/** A complete, publishable Event: 10–10:30am Pacific on December 3, 2026. */
const storytime = (overrides: EventData = {}): EventData => ({
  kind: 'event',
  title: 'Baby Storytime',
  description: 'Songs and stories for babies.',
  ageRange: { min: 0, max: 2 },
  costTier: 'free',
  startsAt: '2026-12-03T18:00:00.000Z',
  endsAt: '2026-12-03T18:30:00.000Z',
  _status: 'published',
  ...overrides,
})

const create = (data: EventData, options: { draft?: boolean } = {}) =>
  payload.create({ collection: 'listings', data: data as Listing, ...options })

/** Runs SQL directly, skipping Payload's hooks and validation, like a script or a race would. */
const rawSql = (query: ReturnType<typeof sql>) =>
  (payload.db as unknown as PostgresAdapter).drizzle.execute(query)

const clearAll = async () => {
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'categories')
  await clearCollection(payload, 'areas')
}

beforeAll(async () => {
  payload = await getTestPayload()
  await clearCollection(payload, 'users')
  const user = await payload.create({
    collection: 'users',
    data: { email: 'editor@example.com', password: 'correct-horse-battery', role: 'editor' },
  })
  editor = { ...user, collection: 'users' }
})

afterAll(async () => {
  await clearAll()
  await clearCollection(payload, 'users')
  await payload.destroy()
})

beforeEach(async () => {
  await clearAll()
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
  museum = await payload.create({
    collection: 'locations',
    data: {
      name: 'Discovery Children’s Museum',
      address: '360 Promenade Pl, Las Vegas, NV 89106',
      area: henderson.id,
    },
  })
})

describe('listings', () => {
  it('lets the Editor create, edit, list, and delete one', async () => {
    const created = await payload.create({
      collection: 'listings',
      data: storytime({
        locations: [library.id],
        registrationUrl: 'https://hendersonlibraries.com/storytime',
        priceNote: 'Free',
      }) as Listing,
      ...asEditor(),
    })
    expect(created).toMatchObject({
      kind: 'event',
      title: 'Baby Storytime',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      registrationUrl: 'https://hendersonlibraries.com/storytime',
      priceNote: 'Free',
    })

    const updated = await payload.update({
      collection: 'listings',
      id: created.id,
      data: { costTier: 'paid' },
      ...asEditor(),
    })
    expect(updated.costTier).toBe('paid')

    const list = await payload.find({ collection: 'listings', ...asEditor() })
    expect(list.docs.map((doc) => doc.title)).toEqual(['Baby Storytime'])

    await payload.delete({ collection: 'listings', id: created.id, ...asEditor() })
    expect((await payload.count({ collection: 'listings' })).totalDocs).toBe(0)
  })

  it('is Special unless marked Regular', async () => {
    const special = await create(storytime())
    expect(special.eventKind).toBe('special')

    const regular = await create(storytime({ eventKind: 'regular' }))
    expect(regular.eventKind).toBe('regular')
  })
})

describe('drafts, history and visitors', () => {
  it('saves an incomplete draft, and refuses to publish it until it is complete', async () => {
    const draft = await payload.create({
      collection: 'listings',
      data: { kind: 'event', title: 'Half-planned Storytime', _status: 'draft' } as Listing,
      draft: true,
      ...asEditor(),
    })
    expect(draft._status).toBe('draft')

    await expect(
      payload.update({
        collection: 'listings',
        id: draft.id,
        data: { _status: 'published' },
        ...asEditor(),
      }),
    ).rejects.toMatchObject({ status: 400 })

    const published = await payload.update({
      collection: 'listings',
      id: draft.id,
      data: storytime({ title: 'Half-planned Storytime' }) as Listing,
      ...asEditor(),
    })
    expect(published._status).toBe('published')
  })

  it('keeps a revision history', async () => {
    const created = await create(storytime())
    await payload.update({
      collection: 'listings',
      id: created.id,
      data: { title: 'Baby & Toddler Storytime' },
    })

    const { docs } = await payload.findVersions({
      collection: 'listings',
      where: { parent: { equals: created.id } },
      sort: 'createdAt',
    })
    expect(docs.map((v) => v.version.title)).toEqual(['Baby Storytime', 'Baby & Toddler Storytime'])
  })

  it('starts with no Editor overrides', async () => {
    const created = await create(storytime())
    expect(created.overrides).toEqual({ kind: false, hidden: false })
  })

  it('shows visitors only published Events the Editor has not hidden', async () => {
    await create(storytime({ title: 'Draft Storytime', _status: 'draft' }), { draft: true })
    await create(storytime({ title: 'Hidden Storytime', overrides: { hidden: true } }))
    await create(storytime({ title: 'Live Storytime' }))

    const visible = await payload.find({ collection: 'listings', overrideAccess: false })
    expect(visible.docs.map((doc) => doc.title)).toEqual(['Live Storytime'])

    const all = await payload.find({ collection: 'listings', ...asEditor() })
    expect(all.docs).toHaveLength(3)
  })

  it('lets visitors read but not change them', async () => {
    const created = await create(storytime())

    await expect(
      payload.create({
        collection: 'listings',
        data: storytime() as Listing,
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({
        collection: 'listings',
        id: created.id,
        data: { title: 'Nope' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.delete({ collection: 'listings', id: created.id, overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
  })

  it('translates the title, description and Price Note', async () => {
    const created = await create(storytime({ priceNote: 'Free' }))
    await payload.update({
      collection: 'listings',
      id: created.id,
      data: { title: 'Cuentos para bebés', description: 'Canciones.', priceNote: 'Gratis' },
      locale: 'es',
    })

    const spanish = await payload.findByID({ collection: 'listings', id: created.id, locale: 'es' })
    expect(spanish).toMatchObject({
      title: 'Cuentos para bebés',
      priceNote: 'Gratis',
      slug: 'baby-storytime-2026-12-03',
    })
  })
})

describe('the slug', () => {
  it('is the title plus the Las Vegas date of the start', async () => {
    const created = await create(storytime())
    expect(created.slug).toBe('baby-storytime-2026-12-03')

    // 9pm on December 3 in Las Vegas is already December 4 in UTC.
    const evening = await create(
      storytime({
        title: 'Family Movie Night',
        startsAt: '2026-12-04T05:00:00.000Z',
        endsAt: '2026-12-04T07:00:00.000Z',
      }),
    )
    expect(evening.slug).toBe('family-movie-night-2026-12-03')
  })

  it('gets a numeric suffix for the same title on the same day', async () => {
    const slugs = []
    for (const startsAt of [
      '2026-12-03T18:00:00.000Z',
      '2026-12-03T19:00:00.000Z',
      '2026-12-03T20:00:00.000Z',
    ]) {
      slugs.push((await create(storytime({ startsAt, endsAt: startsAt }))).slug)
    }
    expect(slugs).toEqual([
      'baby-storytime-2026-12-03',
      'baby-storytime-2026-12-03-2',
      'baby-storytime-2026-12-03-3',
    ])

    const nextDay = await create(
      storytime({ startsAt: '2026-12-04T18:00:00.000Z', endsAt: '2026-12-04T18:30:00.000Z' }),
    )
    expect(nextDay.slug).toBe('baby-storytime-2026-12-04')
  })

  it('stays the same when the title or date changes after publishing', async () => {
    const created = await create(storytime())

    const renamed = await payload.update({
      collection: 'listings',
      id: created.id,
      data: {
        title: 'Lapsit Storytime',
        startsAt: '2026-12-10T18:00:00.000Z',
        endsAt: '2026-12-10T18:30:00.000Z',
        slug: 'something-else',
      },
    })
    expect(renamed.slug).toBe('baby-storytime-2026-12-03')
  })

  it('follows the title and date while the Event is a draft that was never published', async () => {
    await create(storytime())
    const draft = await create(
      {
        kind: 'event',
        title: 'Baby Storytim',
        startsAt: '2026-12-03T19:00:00.000Z',
        _status: 'draft',
      },
      { draft: true },
    )
    expect(draft.slug).toBe('baby-storytim-2026-12-03')

    const fixed = await payload.update({
      collection: 'listings',
      id: draft.id,
      data: { title: 'Baby Storytime', _status: 'draft' },
      draft: true,
    })
    expect(fixed.slug).toBe('baby-storytime-2026-12-03-2')

    // Saving it again doesn't count its own slug as a duplicate.
    const published = await payload.update({
      collection: 'listings',
      id: draft.id,
      data: storytime({ startsAt: '2026-12-03T19:00:00.000Z', endsAt: '2026-12-03T19:30:00.000Z' }),
    })
    expect(published.slug).toBe('baby-storytime-2026-12-03-2')
  })

  it('follows a date changed while editing the unpublished draft in Spanish', async () => {
    const draft = await create(
      { title: 'Baby Storytime', startsAt: '2026-12-03T18:00:00.000Z', _status: 'draft' },
      { draft: true },
    )

    const published = await payload.update({
      collection: 'listings',
      id: draft.id,
      data: storytime({
        title: 'Cuentos para bebés',
        startsAt: '2026-12-10T18:00:00.000Z',
        endsAt: '2026-12-10T18:30:00.000Z',
      }),
      locale: 'es',
    })
    expect(published.slug).toBe('baby-storytime-2026-12-10')
  })

  it('refuses a start that is not a date with a validation error', async () => {
    await expect(create(storytime({ startsAt: 'not-a-date' }))).rejects.toMatchObject({
      data: { errors: expect.arrayContaining([expect.objectContaining({ path: 'startsAt' })]) },
    })
  })

  it('waits for a start date', async () => {
    const draft = await create(
      { kind: 'event', title: 'Baby Storytime', _status: 'draft' },
      { draft: true },
    )
    expect(draft.slug ?? null).toBeNull()

    const published = await payload.update({
      collection: 'listings',
      id: draft.id,
      data: storytime(),
    })
    expect(published.slug).toBe('baby-storytime-2026-12-03')
  })
})

describe('times', () => {
  it('are entered and stored in Las Vegas time', async () => {
    const created = await create(storytime())
    expect(created).toMatchObject({
      startsAt_tz: 'America/Los_Angeles',
      endsAt_tz: 'America/Los_Angeles',
    })
  })

  it('refuses any other time zone', async () => {
    // Postgres refuses it: the time zone column only allows Las Vegas time.
    await expect(
      create(storytime({ startsAt_tz: 'America/New_York' } as unknown as EventData)),
    ).rejects.toThrow()
    expect((await payload.count({ collection: 'listings' })).totalDocs).toBe(0)
  })

  it('needs a start and an end', async () => {
    const { startsAt: _startsAt, endsAt: _endsAt, ...withoutTimes } = storytime()
    await expect(create(withoutTimes)).rejects.toMatchObject({
      data: {
        errors: expect.arrayContaining([
          expect.objectContaining({ path: 'startsAt' }),
          expect.objectContaining({ path: 'endsAt' }),
        ]),
      },
    })
  })

  it('refuses an end before the start, even in a draft', async () => {
    await expect(create(storytime({ endsAt: '2026-12-03T17:00:00.000Z' }))).rejects.toMatchObject({
      data: { errors: [{ path: 'endsAt' }] },
    })
    await expect(
      create(storytime({ endsAt: '2026-12-03T17:00:00.000Z', _status: 'draft' }), {
        draft: true,
      }),
    ).rejects.toThrow()
    expect((await payload.count({ collection: 'listings' })).totalDocs).toBe(0)
  })
})

describe('the Location', () => {
  it('accepts any Location, or none', async () => {
    const atMuseum = await create(storytime({ locations: [museum.id] }))
    expect(atMuseum.valleyWide).toBe(false)

    const online = await create(storytime({ title: 'Online Storytime' }))
    expect(online.locations ?? []).toEqual([])
    expect(online.valleyWide).toBe(true)
  })

  it('keeps a Location that an Event uses from being deleted', async () => {
    await create(storytime({ locations: [museum.id] }))

    await expect(
      payload.delete({ collection: 'locations', id: museum.id, ...asEditor() }),
    ).rejects.toThrow(/Listing/)
    await expect(rawSql(sql`DELETE FROM locations WHERE id = ${museum.id}`)).rejects.toThrow()
  })

  it('is checked by Postgres: a published Event has a start and an end', async () => {
    const created = await create(storytime())
    await expect(
      rawSql(sql`UPDATE listings SET starts_at = NULL WHERE id = ${created.id}`),
    ).rejects.toThrow()
    await expect(
      rawSql(sql`UPDATE listings SET ends_at = NULL WHERE id = ${created.id}`),
    ).rejects.toThrow()
  })

  it('derives Valley-wide whenever the Event is read, and never stores it', async () => {
    const created = await create(storytime({ locations: [museum.id] }))
    const moved = await payload.update({
      collection: 'listings',
      id: created.id,
      data: { locations: [], valleyWide: false },
    })
    expect(moved.valleyWide).toBe(true)

    const found = await payload.findByID({
      collection: 'listings',
      id: created.id,
      select: { valleyWide: true },
    })
    expect(found.valleyWide).toBe(true)
  })
})
