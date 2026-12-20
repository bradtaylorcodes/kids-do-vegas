import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Resource } from '../../src/payload-types'
import { clearFakeTranslations, fakeTranslations } from '../../src/translation/fakeTranslator'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const publishResource = (data: Partial<Resource> = {}) =>
  payload.create({
    collection: 'resources',
    data: {
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      priceNote: 'Free entry',
      schedule: 'Every day, 6am–11pm',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      category: categoryId,
      _status: 'published',
      ...data,
    } as Resource,
    locale: 'en',
  })

const inSpanish = (id: number) =>
  payload.findByID({ collection: 'resources', id, locale: 'es', fallbackLocale: false })

/** What the cron-triggered runner does for jobs that are already queued. */
const runQueuedJobs = () => payload.jobs.run()

const clearAll = async () => {
  await clearCollection(payload, 'payload-jobs')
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
  clearFakeTranslations()
  const parks = await payload.create({
    collection: 'categories',
    data: { name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
  })
  categoryId = parks.id
})

describe('automatic translation', () => {
  it('writes the Spanish text of a published Resource and makes it Automatic', async () => {
    const resource = await publishResource()

    await runQueuedJobs()

    const spanish = await inSpanish(resource.id)
    expect(spanish).toMatchObject({
      title: '[es] Cornerstone Park',
      description: '[es] A big park with a lake.',
      priceNote: '[es] Free entry',
      schedule: '[es] Every day, 6am–11pm',
      translationStatus: 'automatic',
    })
    expect(fakeTranslations()).toHaveLength(1)
  })
})
