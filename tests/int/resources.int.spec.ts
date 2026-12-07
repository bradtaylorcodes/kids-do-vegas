import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Category, Location, Resource } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let editor: TypedUser
let parks: Category
let library: Location

const asEditor = () => ({ user: editor, overrideAccess: false })

type ResourceData = Partial<Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>>

/** A complete, publishable Resource. */
const park = (overrides: Partial<ResourceData> = {}): ResourceData => ({
  title: 'Cornerstone Park',
  description: 'A big park with a lake and a splash pad.',
  ageRange: { min: 0, max: 18 },
  costTier: 'free',
  category: parks.id,
  _status: 'published',
  ...overrides,
})

const create = (data: ResourceData, options: { draft?: boolean } = {}) =>
  payload.create({ collection: 'resources', data: data as Resource, ...options })

/** Runs SQL directly, skipping Payload's hooks and validation, like a script or a race would. */
const rawSql = (query: ReturnType<typeof sql>) =>
  (payload.db as unknown as PostgresAdapter).drizzle.execute(query)

const clearAll = async () => {
  await clearCollection(payload, 'resources')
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
  parks = await payload.create({
    collection: 'categories',
    data: { name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
    locale: 'en',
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
})

describe('resources', () => {
  it('lets the Editor create, edit, list, and delete one', async () => {
    const created = await payload.create({
      collection: 'resources',
      data: park({
        schedule: 'Daily, 6am to 11pm',
        website: 'https://www.cityofhenderson.com',
        phone: '702-555-0110',
        priceNote: 'Free entry',
        locations: [library.id],
      }) as Resource,
      ...asEditor(),
    })
    expect(created).toMatchObject({
      title: 'Cornerstone Park',
      slug: 'cornerstone-park',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      schedule: 'Daily, 6am to 11pm',
      website: 'https://www.cityofhenderson.com',
      phone: '702-555-0110',
      priceNote: 'Free entry',
    })

    const updated = await payload.update({
      collection: 'resources',
      id: created.id,
      data: { costTier: 'paid' },
      ...asEditor(),
    })
    expect(updated.costTier).toBe('paid')

    const list = await payload.find({ collection: 'resources', ...asEditor() })
    expect(list.docs.map((doc) => doc.title)).toEqual(['Cornerstone Park'])

    await payload.delete({ collection: 'resources', id: created.id, ...asEditor() })
    expect((await payload.count({ collection: 'resources' })).totalDocs).toBe(0)
  })

  it('saves an incomplete draft, and refuses to publish it until it is complete', async () => {
    const draft = await payload.create({
      collection: 'resources',
      data: { title: 'Half-finished Park', _status: 'draft' } as Resource,
      draft: true,
      ...asEditor(),
    })
    expect(draft._status).toBe('draft')

    await expect(
      payload.update({
        collection: 'resources',
        id: draft.id,
        data: { _status: 'published' },
        ...asEditor(),
      }),
    ).rejects.toMatchObject({ status: 400 })

    const published = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: park({ title: 'Half-finished Park' }) as Resource,
      ...asEditor(),
    })
    expect(published._status).toBe('published')
  })

  it('hides drafts from visitors', async () => {
    await create(park({ title: 'Draft Park', _status: 'draft' }), { draft: true })
    await create(park({ title: 'Live Park' }))

    const list = await payload.find({ collection: 'resources', overrideAccess: false })
    expect(list.docs.map((doc) => doc.title)).toEqual(['Live Park'])
  })

  it('keeps a revision history', async () => {
    const created = await create(park())
    await payload.update({
      collection: 'resources',
      id: created.id,
      data: { title: 'Cornerstone Park & Lake' },
    })

    const { docs } = await payload.findVersions({
      collection: 'resources',
      where: { parent: { equals: created.id } },
      sort: 'createdAt',
    })
    expect(docs.map((v) => v.version.title)).toEqual([
      'Cornerstone Park',
      'Cornerstone Park & Lake',
    ])
  })

  it('lets visitors read but not change them', async () => {
    const created = await create(park())

    await expect(
      payload.create({ collection: 'resources', data: park() as Resource, overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({
        collection: 'resources',
        id: created.id,
        data: { title: 'Nope' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.delete({ collection: 'resources', id: created.id, overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
  })
})

describe('the Age Range', () => {
  it.each([
    [{ min: -1, max: 5 }, 'ageRange.min'],
    [{ min: 0, max: 19 }, 'ageRange.max'],
    [{ min: 19, max: 19 }, 'ageRange.min'],
    [{ min: 10, max: 5 }, 'ageRange.max'],
    [{ min: 2.5, max: 5 }, 'ageRange.min'],
  ])('refuses %j', async (ageRange, path) => {
    await expect(create(park({ ageRange }))).rejects.toMatchObject({
      data: { errors: expect.arrayContaining([expect.objectContaining({ path })]) },
    })
    expect((await payload.count({ collection: 'resources' })).totalDocs).toBe(0)
  })

  it.each([[{ min: 0, max: 0 }], [{ min: 5, max: 10 }], [{ min: 18, max: 18 }]])(
    'accepts %j',
    async (ageRange) => {
      const created = await create(park({ ageRange }))
      expect(created.ageRange).toEqual(ageRange)
    },
  )

  it('is required', async () => {
    await expect(create(park({ ageRange: {} as Resource['ageRange'] }))).rejects.toMatchObject({
      data: {
        errors: expect.arrayContaining([
          expect.objectContaining({ path: 'ageRange.min' }),
          expect.objectContaining({ path: 'ageRange.max' }),
        ]),
      },
    })
  })

  it('refuses min > max in an update that changes only one end', async () => {
    const created = await create(park({ ageRange: { min: 5, max: 10 } }))

    await expect(
      payload.update({
        collection: 'resources',
        id: created.id,
        data: { ageRange: { min: 12 } } as Partial<Resource>,
      }),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('is enforced by Postgres even for drafts, which skip validation', async () => {
    await expect(
      create(park({ ageRange: { min: 10, max: 5 }, _status: 'draft' }), { draft: true }),
    ).rejects.toThrow()
    await expect(
      create(park({ ageRange: { min: 0, max: 30 }, _status: 'draft' }), { draft: true }),
    ).rejects.toThrow()
    expect((await payload.count({ collection: 'resources' })).totalDocs).toBe(0)
  })
})

describe('the Cost Tier', () => {
  it('is required', async () => {
    const { costTier: _costTier, ...withoutCostTier } = park()

    await expect(create(withoutCostTier as ResourceData)).rejects.toMatchObject({
      data: { errors: [{ path: 'costTier' }] },
    })
    expect((await payload.count({ collection: 'resources' })).totalDocs).toBe(0)
  })

  it('is either Free or Paid', async () => {
    for (const costTier of ['free', 'paid'] as const) {
      await create(park({ title: `Park ${costTier}`, costTier }))
    }
    await expect(create(park({ costTier: 'cheap' as Resource['costTier'] }))).rejects.toMatchObject(
      { data: { errors: [{ path: 'costTier' }] } },
    )
  })
})

describe('Category and Locations', () => {
  it('requires a Category', async () => {
    const { category: _category, ...withoutCategory } = park()

    await expect(create(withoutCategory as ResourceData)).rejects.toMatchObject({
      data: { errors: [{ path: 'category' }] },
    })
  })

  it('is Valley-wide with no Locations, which is derived and never stored', async () => {
    const valleyWide = await create(park({ title: 'Nevada 211' }))
    expect(valleyWide.locations ?? []).toEqual([])
    expect(valleyWide.valleyWide).toBe(true)

    const local = await create(park({ locations: [library.id] }))
    expect(local.valleyWide).toBe(false)

    const moved = await payload.update({
      collection: 'resources',
      id: local.id,
      data: { locations: [], valleyWide: false },
    })
    expect(moved.valleyWide).toBe(true)

    const found = await payload.findByID({
      collection: 'resources',
      id: valleyWide.id,
      select: { valleyWide: true },
    })
    expect(found.valleyWide).toBe(true)
  })

  it('keeps a Category that a Resource uses from being deleted', async () => {
    await create(park())

    await expect(
      payload.delete({ collection: 'categories', id: parks.id, ...asEditor() }),
    ).rejects.toThrow(/Resource/)
    expect((await payload.count({ collection: 'categories' })).totalDocs).toBe(1)

    // Postgres refuses too, so a write path that skips the hook can't clear the Category.
    await expect(rawSql(sql`DELETE FROM categories WHERE id = ${parks.id}`)).rejects.toThrow()
    expect((await payload.count({ collection: 'categories' })).totalDocs).toBe(1)
  })

  it('keeps a Location that a Resource uses from being deleted', async () => {
    const local = await create(park({ locations: [library.id] }))

    await expect(
      payload.delete({ collection: 'locations', id: library.id, ...asEditor() }),
    ).rejects.toThrow(/Resource/)
    await expect(rawSql(sql`DELETE FROM locations WHERE id = ${library.id}`)).rejects.toThrow()
    const found = await payload.findByID({ collection: 'resources', id: local.id })
    expect(found.valleyWide).toBe(false)

    await payload.update({ collection: 'resources', id: local.id, data: { locations: [] } })
    await payload.delete({ collection: 'locations', id: library.id, ...asEditor() })
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(0)
  })

  it('lets a Location that only old revisions used be deleted', async () => {
    const local = await create(park({ locations: [library.id] }))
    await payload.update({ collection: 'resources', id: local.id, data: { locations: [] } })

    await payload.delete({ collection: 'locations', id: library.id, ...asEditor() })
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(0)
  })
})

describe('the slug', () => {
  it('is generated from the English title and stays the same when the title changes', async () => {
    const created = await create(park())
    expect(created.slug).toBe('cornerstone-park')

    const renamed = await payload.update({
      collection: 'resources',
      id: created.id,
      data: { title: 'Cornerstone Park and Lake', slug: 'something-else' },
    })
    expect(renamed.slug).toBe('cornerstone-park')
  })

  it('follows the title while the Resource is a draft that has never been published', async () => {
    const draft = await create({ title: 'Cornerstone Prak', _status: 'draft' }, { draft: true })
    expect(draft.slug).toBe('cornerstone-prak')

    const fixed = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: { title: 'Cornerstone Park', _status: 'draft' },
      draft: true,
    })
    expect(fixed.slug).toBe('cornerstone-park')

    const published = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: park({ title: 'Cornerstone Park and Lake' }) as Resource,
    })
    expect(published.slug).toBe('cornerstone-park-and-lake')
  })

  it('stays the same in a draft, and after unpublishing, once it has been published', async () => {
    const created = await create(park())

    const draft = await payload.update({
      collection: 'resources',
      id: created.id,
      data: { title: 'Cornerstone Park and Lake', _status: 'draft' },
      draft: true,
    })
    expect(draft.slug).toBe('cornerstone-park')

    await payload.update({ collection: 'resources', id: created.id, data: { _status: 'draft' } })
    const renamed = await payload.update({
      collection: 'resources',
      id: created.id,
      data: { title: 'Lake Park', _status: 'draft' },
      draft: true,
    })
    expect(renamed.slug).toBe('cornerstone-park')
  })

  it('keeps a draft slug when the draft is saved in Spanish', async () => {
    const draft = await create({ title: 'Cornerstone Park', _status: 'draft' }, { draft: true })

    const spanish = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: { title: 'Parque Cornerstone', _status: 'draft' },
      draft: true,
      locale: 'es',
    })
    expect(spanish.slug).toBe('cornerstone-park')
  })

  it('is generated when a draft saved without a title gets one', async () => {
    const draft = await create({ _status: 'draft' }, { draft: true })
    expect(draft.slug ?? null).toBeNull()

    const published = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: park({ title: 'Lake Las Vegas Park' }) as Resource,
    })
    expect(published.slug).toBe('lake-las-vegas-park')
  })

  it('is not generated, or taken from the write, when that draft is saved in Spanish', async () => {
    const draft = await create({ _status: 'draft' }, { draft: true })

    const spanish = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: { title: 'Parque Cornerstone', slug: 'parque-cornerstone', _status: 'draft' },
      draft: true,
      locale: 'es',
    })
    expect(spanish.slug ?? null).toBeNull()

    const published = await payload.update({
      collection: 'resources',
      id: draft.id,
      data: park() as Resource,
      locale: 'en',
    })
    expect(published.slug).toBe('cornerstone-park')
  })

  it('is shared by both languages', async () => {
    const created = await create(park())
    await payload.update({
      collection: 'resources',
      id: created.id,
      data: { title: 'Parque Cornerstone' },
      locale: 'es',
    })

    const spanish = await payload.findByID({
      collection: 'resources',
      id: created.id,
      locale: 'es',
    })
    expect(spanish).toMatchObject({ title: 'Parque Cornerstone', slug: 'cornerstone-park' })
  })

  it('is unique', async () => {
    await create(park())

    await expect(create(park())).rejects.toMatchObject({
      data: { errors: [{ path: 'slug' }] },
    })
  })
})

describe('translations', () => {
  it('translates the title, description, Price Note, and schedule', async () => {
    const created = await create(park({ priceNote: 'Free entry', schedule: 'Daily, 6am to 11pm' }))
    await payload.update({
      collection: 'resources',
      id: created.id,
      data: {
        title: 'Parque Cornerstone',
        description: 'Un parque grande.',
        priceNote: 'Entrada gratuita',
        schedule: 'Todos los días, de 6am a 11pm',
      },
      locale: 'es',
    })

    const english = await payload.findByID({
      collection: 'resources',
      id: created.id,
      locale: 'en',
    })
    expect(english).toMatchObject({
      title: 'Cornerstone Park',
      priceNote: 'Free entry',
      schedule: 'Daily, 6am to 11pm',
    })
    const spanish = await payload.findByID({
      collection: 'resources',
      id: created.id,
      locale: 'es',
    })
    expect(spanish).toMatchObject({
      title: 'Parque Cornerstone',
      description: 'Un parque grande.',
      priceNote: 'Entrada gratuita',
      schedule: 'Todos los días, de 6am a 11pm',
    })
  })
})

describe('the Source', () => {
  it('is hand-entered by default', async () => {
    const created = await create(park())
    expect(created.source?.kind).toBe('hand-entered')
  })

  it('records the Collector, the Source’s ID, and the Source URL of a collected one', async () => {
    const created = await create(
      park({
        source: {
          kind: 'collected',
          collector: 'library-calendar',
          sourceId: 'evt-123',
          url: 'https://lvccld.org/events/123',
        },
      }),
    )
    expect(created.source).toMatchObject({
      kind: 'collected',
      collector: 'library-calendar',
      sourceId: 'evt-123',
      url: 'https://lvccld.org/events/123',
    })
  })

  it('needs the Collector, the Source’s ID, and the Source URL when collected', async () => {
    await expect(create(park({ source: { kind: 'collected' } }))).rejects.toMatchObject({
      data: {
        errors: expect.arrayContaining([
          expect.objectContaining({ path: 'source.collector' }),
          expect.objectContaining({ path: 'source.sourceId' }),
          expect.objectContaining({ path: 'source.url' }),
        ]),
      },
    })
  })

  it('is checked by Postgres even for drafts, which skip validation', async () => {
    await expect(
      create(
        park({ source: { kind: 'collected', collector: 'library-calendar' }, _status: 'draft' }),
        { draft: true },
      ),
    ).rejects.toThrow()
    expect((await payload.count({ collection: 'resources' })).totalDocs).toBe(0)

    const draft = await create(
      park({
        source: {
          kind: 'collected',
          collector: 'library-calendar',
          sourceId: 'evt-123',
          url: 'https://lvccld.org/events/123',
        },
        _status: 'draft',
      }),
      { draft: true },
    )
    expect(draft.source?.kind).toBe('collected')
  })

  it('refuses a Source URL that is not a full web address', async () => {
    await expect(
      create(park({ source: { kind: 'hand-entered', url: 'lvccld.org' } })),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'source.url' }] } })
  })
})
