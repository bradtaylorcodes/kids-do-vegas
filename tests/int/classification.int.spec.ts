import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { fromYears } from '../../src/fields/ages'
import type { Category, Listing } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let parks: Category
let location: number
const clear = async () => {
  await clearCollection(payload, 'payload-jobs')
  await clearCollection(payload, 'translation-cache')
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
  parks = await payload.create({
    collection: 'categories',
    data: { name: 'Parks', slug: 'parks', directories: 'outings' },
  })
  const area = await payload.create({ collection: 'areas', data: { name: 'East', slug: 'east' } })
  location = (
    await payload.create({
      collection: 'locations',
      data: { name: 'Park', address: '1 Main St', area: area.id },
    })
  ).id
})
const place = (extra: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    depth: 0,
    data: {
      title: 'Park',
      slug: 'park',
      kind: 'place',
      ageRange: fromYears({ min: 0, max: 18 }),
      costTier: 'free',
      source: { kind: 'hand-entered' },
      categories: [parks.id],
      locations: [location],
      _status: 'published',
      ...extra,
    },
  })
const child = () =>
  payload.create({
    collection: 'categories',
    data: { name: 'Playgrounds', slug: 'playgrounds', directories: 'family', parent: parks.id },
  })

it('includes the last month of the oldest year', () => {
  expect(fromYears({ min: 0, max: 18 })).toEqual({ min: 0, max: 227 })
  expect(fromYears({ min: 8, max: 12 })).toEqual({ min: 96, max: 155 })
})
it('unions Categories, replaces placement with an override and restores inheritance', async () => {
  const other = await child()
  const { id, directories } = await place({ categories: [parks.id, other.id] })
  expect(directories).toBe('both')
  const save = (data: Partial<Listing>) => payload.update({ collection: 'listings', id, data })
  expect((await save({ directoryOverride: 'outings' })).directories).toBe('outings')
  await payload.update({ collection: 'categories', id: parks.id, data: { directories: 'family' } })
  expect((await payload.findByID({ collection: 'listings', id })).directories).toBe('outings')
  expect((await save({ directoryOverride: null })).directories).toBe('family')
})
it('refreshes searchable placement without publishing pending changes', async () => {
  const { id } = await place()
  await payload.update({
    collection: 'listings',
    id,
    draft: true,
    data: { title: 'Unpublished edit', _status: 'draft' },
  })
  await payload.update({ collection: 'categories', id: parks.id, data: { directories: 'family' } })
  const live = await payload.find({
    collection: 'listings',
    where: { directories: { equals: 'family' } },
    overrideAccess: false,
  })
  expect(live.docs.map((doc) => doc.title)).toEqual(['Park'])
  expect(await payload.findByID({ collection: 'listings', id, draft: true })).toMatchObject({
    title: 'Unpublished edit',
    directories: 'family',
    _status: 'draft',
  })
})
it('prevents a third level, cycles and reparenting a Category with children', async () => {
  const other = await child()
  const root = await payload.create({
    collection: 'categories',
    data: { name: 'Root', slug: 'root', directories: 'both' },
  })
  for (const [id, parent] of [
    [parks.id, parks.id],
    [parks.id, other.id],
    [parks.id, root.id],
    [root.id, other.id],
  ]) {
    await expect(
      payload.update({ collection: 'categories', id, data: { parent } }),
    ).rejects.toThrow()
  }
})
it('scopes Amenities to Categories, including parents, and checks independent seasons', async () => {
  const { id: amenity } = await payload.create({
    collection: 'amenities',
    data: { name: 'Splash pad', slug: 'splash-pad' },
  })
  const season = { startMonth: 11, startDay: 1, endMonth: 2, endDay: 28 }
  await expect(place({ amenities: [{ amenity }] })).rejects.toThrow()
  await payload.update({ collection: 'categories', id: parks.id, data: { amenities: [amenity] } })
  const other = await child()
  await expect(place({ amenities: [{ amenity }, { amenity }] })).rejects.toThrow()
  await expect(place({ season: { startMonth: 1 } })).rejects.toThrow()
  await expect(
    place({ amenities: [{ amenity, season: { ...season, endDay: 30 } }] }),
  ).rejects.toThrow()
  const doc = await place({
    categories: [other.id],
    amenities: [{ amenity, season }],
    hours: 'Dawn to dusk',
  })
  expect(doc.amenities?.[0].season).toMatchObject(season)
  expect(doc.season?.startMonth ?? null).toBeNull()
})
it('requires exactly one Location per Place and prevents Place features on Services', async () => {
  await expect(place({ locations: [] })).rejects.toThrow()
  await expect(place({ kind: 'service', hours: 'Daily' })).rejects.toThrow()
})

async function allowSplashPad() {
  const { id } = await payload.create({
    collection: 'amenities',
    data: { name: 'Splash pad', slug: 'splash-pad' },
  })
  await payload.update({ collection: 'categories', id: parks.id, data: { amenities: [id] } })
  return id
}

it('protects inherited Amenities on published Places even with a newer draft', async () => {
  const amenity = await allowSplashPad()
  const playgrounds = await child()
  const { id } = await place({ categories: [playgrounds.id], amenities: [{ amenity }] })
  await payload.update({
    collection: 'listings',
    id,
    draft: true,
    data: { amenities: [], _status: 'draft' },
  })
  await expect(
    payload.update({ collection: 'categories', id: parks.id, data: { amenities: [] } }),
  ).rejects.toMatchObject({ status: 400 })
  await expect(
    payload.update({ collection: 'categories', id: playgrounds.id, data: { parent: null } }),
  ).rejects.toMatchObject({ status: 400 })
  await payload.update({
    collection: 'categories',
    id: playgrounds.id,
    data: { amenities: [amenity] },
  })
  await payload.update({ collection: 'categories', id: parks.id, data: { amenities: [] } })
  expect(
    (await payload.findByID({ collection: 'listings', id, depth: 0 })).amenities?.[0].amenity,
  ).toBe(amenity)
})

it('protects draft-only Amenities and respects other Categories that still allow them', async () => {
  const amenity = await allowSplashPad()
  const other = await child()
  const { id } = await place()
  await payload.update({
    collection: 'listings',
    id,
    draft: true,
    data: { categories: [parks.id, other.id], amenities: [{ amenity }], _status: 'draft' },
  })
  await expect(
    payload.update({ collection: 'categories', id: parks.id, data: { amenities: [] } }),
  ).rejects.toMatchObject({ status: 400 })
  await payload.update({ collection: 'categories', id: other.id, data: { amenities: [amenity] } })
  await payload.update({ collection: 'categories', id: parks.id, data: { amenities: [] } })
})

it('requires clearing incompatible details before switching kinds', async () => {
  const { id } = await place({ hours: 'Daily' })
  const save = (data: Partial<Listing>) => payload.update({ collection: 'listings', id, data })
  await expect(save({ kind: 'service' })).rejects.toMatchObject({ status: 400 })
  await save({ kind: 'service', hours: null, schedule: 'Weekdays' })
  await expect(save({ kind: 'place' })).rejects.toMatchObject({ status: 400 })
  expect((await save({ kind: 'place', schedule: null })).kind).toBe('place')
})

it('refreshes inherited placement across multiple Categories and preserves overrides', async () => {
  const other = await child()
  const categories = [parks.id, other.id]
  const { id } = await place({ categories })
  await payload.update({
    collection: 'listings',
    id,
    draft: true,
    data: { directoryOverride: 'family', _status: 'draft' },
  })
  const read = async (draft: boolean) =>
    (await payload.findByID({ collection: 'listings', id, draft })).directories
  expect(await read(false)).toBe('both')
  for (const [directories, expected] of [
    ['outings', 'outings'],
    ['both', 'both'],
    ['family', 'both'],
  ] as const) {
    await payload.update({ collection: 'categories', id: other.id, data: { directories } })
    expect(await read(false)).toBe(expected)
    expect(await read(true)).toBe('family')
  }
})

it('keeps automatic translation across Place and Service switches', async () => {
  const { id } = await place({ hours: 'Daily' })
  const spanish = () =>
    payload.findByID({ collection: 'listings', id, locale: 'es', fallbackLocale: false })
  await payload.jobs.run()
  expect(await spanish()).toMatchObject({ hours: '[es] Daily', translationStatus: 'automatic' })

  await payload.update({
    collection: 'listings',
    id,
    locale: 'en',
    data: { kind: 'service', hours: null, schedule: 'Mondays' },
  })
  // The old field must be gone even if the translation job is delayed or fails.
  expect(await spanish()).toMatchObject({ hours: null, translationStatus: 'automatic' })
  await payload.jobs.run()
  expect(await spanish()).toMatchObject({
    schedule: '[es] Mondays',
    translationStatus: 'automatic',
  })

  await payload.update({
    collection: 'listings',
    id,
    locale: 'en',
    data: { kind: 'place', schedule: null, hours: 'Weekends' },
  })
  expect(await spanish()).toMatchObject({ schedule: null, translationStatus: 'automatic' })
  await payload.jobs.run()
  expect(await spanish()).toMatchObject({ hours: '[es] Weekends', translationStatus: 'automatic' })
})

it('protects manually edited Spanish hours when changing kind in English', async () => {
  const { id } = await place({ hours: 'Daily' })
  await payload.update({
    collection: 'listings',
    id,
    locale: 'es',
    data: { title: 'Parque', hours: 'Todos los días' },
  })
  const switchKind = () =>
    payload.update({
      collection: 'listings',
      id,
      locale: 'en',
      data: { kind: 'service', hours: null },
    })
  await expect(switchKind()).rejects.toMatchObject({ status: 400 })
  expect(
    await payload.findByID({ collection: 'listings', id, locale: 'es', fallbackLocale: false }),
  ).toMatchObject({ kind: 'place', hours: 'Todos los días', translationStatus: 'edited' })
  await payload.update({ collection: 'listings', id, locale: 'es', data: { hours: null } })
  expect((await switchKind()).kind).toBe('service')
})

it('clears automatic hours only in the revision that changes kind', async () => {
  const { id } = await place({ hours: 'Daily' })
  await payload.jobs.run()
  await payload.update({
    collection: 'listings',
    id,
    locale: 'en',
    draft: true,
    data: { kind: 'service', hours: null, _status: 'draft' },
  })
  const spanish = (draft: boolean) =>
    payload.findByID({ collection: 'listings', id, locale: 'es', fallbackLocale: false, draft })
  expect(await spanish(true)).toMatchObject({
    kind: 'service',
    hours: null,
    translationStatus: 'automatic',
  })
  expect(await spanish(false)).toMatchObject({
    kind: 'place',
    hours: '[es] Daily',
    translationStatus: 'automatic',
  })
})
