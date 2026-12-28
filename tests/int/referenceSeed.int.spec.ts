import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  referenceAmenities,
  referenceAreas,
  referenceCategories,
  seedReference,
} from '../../src/seed/reference'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
})

afterAll(async () => {
  await payload.destroy()
})

beforeEach(async () => {
  await clearCollection(payload, 'areas')
  await clearCollection(payload, 'categories')
  await clearCollection(payload, 'amenities')
})

const snapshot = async () => {
  const [areas, english, spanish] = await Promise.all([
    payload.find({ collection: 'areas', pagination: false, sort: 'slug' }),
    payload.find({ collection: 'categories', pagination: false, sort: 'slug', locale: 'en' }),
    payload.find({ collection: 'categories', pagination: false, sort: 'slug', locale: 'es' }),
  ])
  return {
    areas: areas.docs.map(({ id, name, slug }) => ({ id, name, slug })),
    categories: english.docs.map(({ id, name, slug, directories }, i) => ({
      id,
      slug,
      directories,
      en: name,
      es: spanish.docs[i]?.name,
    })),
  }
}

describe('the reference seed', () => {
  it('creates the launch Areas and Categories, with Spanish Category names', async () => {
    await seedReference(payload)

    const { areas, categories } = await snapshot()
    expect(areas.map(({ name, slug }) => ({ name, slug }))).toEqual(
      expect.arrayContaining(referenceAreas),
    )
    expect(areas).toHaveLength(referenceAreas.length)
    expect(
      categories.map(({ slug, en, es, directories }) => ({ slug, directories, name: { en, es } })),
    ).toEqual(expect.arrayContaining(referenceCategories))
    expect(categories).toHaveLength(referenceCategories.length)
  })

  it('leaves the same records when run twice', async () => {
    await seedReference(payload)
    const first = await snapshot()

    await seedReference(payload)

    expect(await snapshot()).toEqual(first)
  })

  it("matches records by slug and keeps the Editor's edits", async () => {
    await seedReference(payload)
    const [henderson] = (
      await payload.find({ collection: 'areas', where: { slug: { equals: 'henderson' } } })
    ).docs
    await payload.update({
      collection: 'areas',
      id: henderson!.id,
      data: { name: 'Henderson & Green Valley' },
    })

    await seedReference(payload)

    const after = await payload.find({
      collection: 'areas',
      where: { slug: { equals: 'henderson' } },
    })
    expect(after.docs.map(({ id, name }) => ({ id, name }))).toEqual([
      { id: henderson!.id, name: 'Henderson & Green Valley' },
    ])
  })

  it('fills in a missing Spanish Category name', async () => {
    await payload.create({
      collection: 'categories',
      data: { directories: 'outings', name: 'Libraries', slug: 'libraries' },
      locale: 'en',
    })

    await seedReference(payload)

    const [libraries] = (
      await payload.find({
        collection: 'categories',
        where: { slug: { equals: 'libraries' } },
        locale: 'es',
        fallbackLocale: false,
      })
    ).docs
    expect(libraries?.name).toBe('Bibliotecas')
  })

  const parks = async () =>
    (
      await payload.find({
        collection: 'categories',
        where: { slug: { equals: 'parks-playgrounds' } },
        depth: 1,
        locale: 'es',
        fallbackLocale: false,
      })
    ).docs[0]
  const amenityNames = async () =>
    ((await parks()).amenities ?? []).map((a) => (typeof a === 'object' ? a.name : a))

  it('creates the approved Amenities, with Spanish names, and allows them in parks', async () => {
    await seedReference(payload)

    expect(await amenityNames()).toEqual(referenceAmenities.map(({ name }) => name.es))
  })

  it('leaves an Amenity the Editor removed from parks out, and adds only a missing one', async () => {
    await seedReference(payload)
    const { id, amenities } = await parks()
    const [playground, splashPad, ...rest] = amenities!.map((a) =>
      typeof a === 'object' ? a.id : a,
    )
    await payload.update({ collection: 'categories', id, data: { amenities: rest } })
    await payload.delete({ collection: 'amenities', id: splashPad })

    await seedReference(payload)

    const now = (await parks()).amenities!.map((a) => (typeof a === 'object' ? a.id : a))
    expect(now).not.toContain(playground)
    expect(await amenityNames()).toContain('Área de chapoteo')
    expect(now).toHaveLength(rest.length + 1)
  })
})
