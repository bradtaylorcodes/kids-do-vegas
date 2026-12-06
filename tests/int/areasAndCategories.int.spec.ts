import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { clearCollection, getTestPayload } from '../helpers/payload'

// The type requires `slug`; these tests check the slug field fills it in from the name.
const named = (name: string, slug?: string) =>
  ({ name, ...(slug ? { slug } : {}) }) as { name: string; slug: string }

let payload: Payload
let editor: TypedUser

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
  await clearCollection(payload, 'users')
  await payload.destroy()
})

beforeEach(async () => {
  await clearCollection(payload, 'areas')
  await clearCollection(payload, 'categories')
})

describe.each(['areas', 'categories'] as const)('%s', (collection) => {
  const create = (name: string, slug?: string) =>
    payload.create({
      collection,
      data: named(name, slug),
      user: editor,
      overrideAccess: false,
    })

  it('lets the Editor create, edit, list, and delete one', async () => {
    const created = await create('Somewhere Fun')

    const updated = await payload.update({
      collection,
      id: created.id,
      data: { name: 'Somewhere Funner' },
      user: editor,
      overrideAccess: false,
    })
    expect(updated.name).toBe('Somewhere Funner')

    const list = await payload.find({ collection, user: editor, overrideAccess: false })
    expect(list.docs.map((doc) => doc.name)).toEqual(['Somewhere Funner'])

    await payload.delete({ collection, id: created.id, user: editor, overrideAccess: false })
    expect((await payload.count({ collection })).totalDocs).toBe(0)
  })

  it('generates the slug from the name', async () => {
    const created = await create('Parks & Playgrounds')

    expect(created.slug).toBe('parks-playgrounds')
  })

  it('keeps a slug given on create', async () => {
    const created = await create('Downtown and Central', 'downtown-central')

    expect(created.slug).toBe('downtown-central')
  })

  it.each(['parks/playgrounds', 'henderson - Copy', 'Henderson', '-henderson'])(
    'refuses a slug given on create that is not a URL segment: %s',
    async (slug) => {
      await expect(create('Henderson', slug)).rejects.toMatchObject({
        data: { errors: [{ path: 'slug' }] },
      })
      expect((await payload.count({ collection })).totalDocs).toBe(0)
    },
  )

  it('refuses a badly formed slug even when written straight to the database', async () => {
    await expect(
      payload.db.create({ collection, data: { name: 'Henderson', slug: 'henderson - Copy' } }),
    ).rejects.toThrow()
  })

  it('cannot be duplicated, since the copy would need its own slug', async () => {
    const created = await create('Henderson')

    await expect(payload.duplicate({ collection, id: created.id })).rejects.toThrow()
    expect((await payload.count({ collection })).totalDocs).toBe(1)
  })

  it('keeps the slug when the name changes', async () => {
    const created = await create('Libraries')

    const updated = await payload.update({
      collection,
      id: created.id,
      data: { name: 'Public Libraries' },
      user: editor,
      overrideAccess: false,
    })

    expect(updated.slug).toBe('libraries')
  })

  it('keeps the slug even when an update sets it, whatever the write path', async () => {
    const created = await create('Libraries')

    const updated = await payload.update({
      collection,
      id: created.id,
      data: { slug: 'something-else' },
    })

    expect(updated.slug).toBe('libraries')
  })

  it('refuses a second record with the same slug', async () => {
    await create('Henderson')

    await expect(create('Henderson')).rejects.toThrow()
    await expect(
      payload.create({ collection, data: { name: 'Other', slug: 'henderson' } }),
    ).rejects.toThrow()
    expect((await payload.count({ collection })).totalDocs).toBe(1)
  })

  it('lets visitors read but not change them', async () => {
    const created = await create('Henderson')

    const list = await payload.find({ collection, overrideAccess: false })
    expect(list.docs.map((doc) => doc.slug)).toEqual(['henderson'])

    await expect(
      payload.create({ collection, data: named('Nope'), overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({
        collection,
        id: created.id,
        data: { name: 'Nope' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.delete({ collection, id: created.id, overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
  })
})

describe('translation', () => {
  it("translates a Category's name into Spanish", async () => {
    const created = await payload.create({
      collection: 'categories',
      data: named('Libraries'),
      locale: 'en',
    })
    await payload.update({
      collection: 'categories',
      id: created.id,
      data: { name: 'Bibliotecas' },
      locale: 'es',
    })

    const english = await payload.findByID({
      collection: 'categories',
      id: created.id,
      locale: 'en',
    })
    const spanish = await payload.findByID({
      collection: 'categories',
      id: created.id,
      locale: 'es',
    })
    expect(english).toMatchObject({ name: 'Libraries', slug: 'libraries' })
    expect(spanish).toMatchObject({ name: 'Bibliotecas', slug: 'libraries' })
  })

  it('refuses to create a Category in Spanish, so its slug comes from the English name', async () => {
    await expect(
      payload.create({ collection: 'categories', data: named('Bibliotecas'), locale: 'es' }),
    ).rejects.toMatchObject({
      data: { errors: [{ path: 'name', message: expect.stringMatching(/English/) }] },
    })
    expect((await payload.count({ collection: 'categories' })).totalDocs).toBe(0)
  })

  it('refuses to create a Category in Spanish even when the slug is given', async () => {
    await expect(
      payload.create({
        collection: 'categories',
        data: named('Bibliotecas', 'libraries'),
        locale: 'es',
      }),
    ).rejects.toMatchObject({
      data: { errors: [{ path: 'name', message: expect.stringMatching(/English/) }] },
    })
    expect((await payload.count({ collection: 'categories' })).totalDocs).toBe(0)
  })

  it('creates an Area in either language, since its name is not translated', async () => {
    const created = await payload.create({
      collection: 'areas',
      data: named('Henderson'),
      locale: 'es',
    })

    expect(created.slug).toBe('henderson')
  })

  it("does not translate an Area's name", async () => {
    const created = await payload.create({
      collection: 'areas',
      data: named('Henderson'),
      locale: 'en',
    })
    await payload.update({
      collection: 'areas',
      id: created.id,
      data: { name: 'Henderson (Green Valley)' },
      locale: 'es',
    })

    const english = await payload.findByID({ collection: 'areas', id: created.id, locale: 'en' })
    expect(english.name).toBe('Henderson (Green Valley)')
  })
})
