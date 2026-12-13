import { createLocalReq, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { automaticTranslationContext } from '../../src/fields/translationStatus'
import type { Event, Resource } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const createResource = (data: Partial<Resource> = {}) =>
  payload.create({
    collection: 'resources',
    data: {
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      category: categoryId,
      _status: 'published',
      ...data,
    } as Resource,
    locale: 'en',
  })

const createEvent = () =>
  payload.create({
    collection: 'events',
    data: {
      title: 'Baby Storytime',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      _status: 'published',
    } as Event,
    locale: 'en',
  })

const updateResource = (
  id: number,
  data: Partial<Resource>,
  locale: 'en' | 'es',
  options: { context?: Record<string, unknown> } = {},
) => payload.update({ collection: 'resources', id, data, locale, ...options })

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

describe('Translation Status', () => {
  it('starts as Not translated', async () => {
    expect((await createResource()).translationStatus).toBe('not-translated')
    expect((await createEvent()).translationStatus).toBe('not-translated')
  })

  it('becomes Edited when the Editor saves a change to a Spanish field', async () => {
    const resource = await createResource()

    await updateResource(resource.id, { title: 'Parque Cornerstone' }, 'es', {
      context: automaticTranslationContext,
    })

    const saved = await updateResource(resource.id, { schedule: 'Todos los días' }, 'es')

    expect(saved.translationStatus).toBe('edited')
  })

  it('becomes Edited for an Event too', async () => {
    const event = await createEvent()

    const saved = await payload.update({
      collection: 'events',
      id: event.id,
      data: { title: 'Cuentos para bebés' },
      locale: 'es',
    })

    expect(saved.translationStatus).toBe('edited')
  })

  it('stays as it was when the Editor edits only English', async () => {
    const resource = await createResource()

    const saved = await updateResource(
      resource.id,
      { title: 'Cornerstone Park & Lake', description: 'A lake and a splash pad.' },
      'en',
    )

    expect(saved.translationStatus).toBe('not-translated')
  })

  it('stays as it was when a Spanish save changes no Spanish text', async () => {
    const resource = await createResource()
    await updateResource(resource.id, { title: 'Parque Cornerstone' }, 'es', {
      context: automaticTranslationContext,
    })

    const saved = await updateResource(
      resource.id,
      { title: 'Parque Cornerstone', costTier: 'paid' },
      'es',
    )

    expect(saved.translationStatus).toBe('automatic')
  })

  it('ignores a status sent with a save', async () => {
    const resource = await createResource()

    const saved = await updateResource(resource.id, { translationStatus: 'edited' }, 'en')

    expect(saved.translationStatus).toBe('not-translated')
  })

  it('becomes Automatic when automatic translation writes the Spanish', async () => {
    const resource = await createResource()

    const saved = await updateResource(
      resource.id,
      { title: 'Parque Cornerstone', description: 'Un parque grande con lago.' },
      'es',
      { context: automaticTranslationContext },
    )

    expect(saved.translationStatus).toBe('automatic')
  })

  it('becomes Edited when the Editor corrects an automatic translation', async () => {
    const resource = await createResource()
    await updateResource(resource.id, { title: 'Parque Cornerstone' }, 'es', {
      context: automaticTranslationContext,
    })

    const saved = await updateResource(resource.id, { title: 'El Parque Cornerstone' }, 'es')

    expect(saved.translationStatus).toBe('edited')
  })

  it('never lets automatic translation overwrite Edited Spanish', async () => {
    const resource = await createResource()
    await updateResource(resource.id, { title: 'El Parque Cornerstone' }, 'es')

    await expect(
      updateResource(resource.id, { title: 'Parque Cornerstone' }, 'es', {
        context: automaticTranslationContext,
      }),
    ).rejects.toMatchObject({ status: 409 })

    const stored = await payload.findByID({
      collection: 'resources',
      id: resource.id,
      locale: 'es',
    })
    expect(stored.title).toBe('El Parque Cornerstone')
    expect(stored.translationStatus).toBe('edited')
  })
})

describe('restoring a version', () => {
  it('brings back the Translation Status that went with its Spanish', async () => {
    const resource = await createResource()
    await updateResource(resource.id, { title: 'Parque Cornerstone' }, 'es', {
      context: automaticTranslationContext,
    })
    await updateResource(resource.id, { title: 'El Parque Cornerstone' }, 'es')
    const { docs } = await payload.findVersions({
      collection: 'resources',
      where: { parent: { equals: resource.id } },
      sort: 'createdAt',
    })
    const [original, automatic] = docs

    const restoredAutomatic = await payload.restoreVersion({
      collection: 'resources',
      id: automatic.id,
    })
    expect(restoredAutomatic.translationStatus).toBe('automatic')

    const restoredOriginal = await payload.restoreVersion({
      collection: 'resources',
      id: original.id,
    })
    expect(restoredOriginal.translationStatus).toBe('not-translated')
  })
})

describe('automatic translation racing an Editor save', () => {
  it.each([
    ['published', false],
    ['draft', true],
  ])('is refused when it waits on the Editor saving Spanish as %s', async (_, draft) => {
    const resource = await createResource()
    // The Editor's save is done but not yet committed when automatic translation starts.
    const transactionID = await payload.db.beginTransaction()
    if (!transactionID) throw new Error('The test database must support transactions')
    const req = await createLocalReq({}, payload)
    req.transactionID = transactionID
    await payload.update({
      collection: 'resources',
      id: resource.id,
      data: { title: 'El Parque Cornerstone' },
      locale: 'es',
      draft,
      req,
    })

    const automatic = updateResource(resource.id, { title: 'Parque Cornerstone' }, 'es', {
      context: automaticTranslationContext,
    })
    const outcome = automatic.then(
      () => 'saved',
      (error: { status?: number }) => error.status,
    )
    // Give the automatic write time to reach the database before the Editor's commits.
    await new Promise((resolve) => setTimeout(resolve, 300))
    await payload.db.commitTransaction(transactionID)

    expect(await outcome).toBe(409)
    const latest = await payload.findByID({
      collection: 'resources',
      id: resource.id,
      locale: 'es',
      draft: true,
    })
    expect(latest.title).toBe('El Parque Cornerstone')
    expect(latest.translationStatus).toBe('edited')
  })
})
