import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { automaticTranslationContext } from '../../src/fields/translationStatus'
import type { Listing } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const createResource = (data: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      kind: 'service',
      categories: [categoryId],
      _status: 'published',
      ...data,
    } as Listing,
    locale: 'en',
  })

const createEvent = () =>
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
    } as Listing,
    locale: 'en',
  })

const updateResource = (
  id: number,
  data: Partial<Listing>,
  locale: 'en' | 'es',
  options: { context?: Record<string, unknown> } = {},
) => payload.update({ collection: 'listings', id, data, locale, ...options })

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
      collection: 'listings',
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
})
