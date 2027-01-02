import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { skipAutomaticTranslationContext } from '../../src/fields/translationStatus'
import { planRetranslation, queueRetranslation } from '../../src/jobs/retranslateListings'
import type { Listing } from '../../src/payload-types'
import {
  clearFakeTranslations,
  failFakeTranslations,
  fakeTranslations,
} from '../../src/translation/fakeTranslator'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const createListing = (data: Partial<Listing> = {}, options: { skipTranslation?: boolean } = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      title: 'Hartke Park',
      description: 'A park with a skate park and a splash pad.',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      kind: 'service',
      categories: [categoryId],
      _status: 'published',
      ...data,
    } as Listing,
    locale: 'en',
    context: options.skipTranslation ? skipAutomaticTranslationContext : undefined,
  })

const clearAll = async () => {
  await clearCollection(payload, 'payload-jobs')
  await clearCollection(payload, 'translation-cache')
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
  clearFakeTranslations()
  const parks = await payload.create({
    collection: 'categories',
    data: { directories: 'outings', name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
  })
  categoryId = parks.id
})

describe('re-translating published Listings', () => {
  it('plans and queues published Automatic and Not translated Listings, skipping Edited, drafts and newer drafts', async () => {
    const automatic = await createListing({ title: 'Hartke Park', slug: 'hartke-park' })
    await payload.jobs.run()

    const notTranslated = await createListing(
      { title: 'Sunset Park', slug: 'sunset-park' },
      { skipTranslation: true },
    )

    const edited = await createListing({ title: 'Craig Ranch Park', slug: 'craig-ranch' })
    await payload.jobs.run()
    await payload.update({
      collection: 'listings',
      id: edited.id,
      data: { title: 'Parque Craig Ranch' },
      locale: 'es',
    })

    const draft = await createListing({
      title: 'Draft Park',
      slug: 'draft-park',
      _status: 'draft',
    })

    const withNewerDraft = await createListing({
      title: 'Discovery Park',
      slug: 'discovery-park',
    })
    await payload.jobs.run()
    await payload.update({
      collection: 'listings',
      id: withNewerDraft.id,
      data: { title: 'Discovery Park (draft edit)' },
      locale: 'en',
      draft: true,
    })

    const plan = await planRetranslation(payload)
    expect(plan.queue.map((item) => item.id)).toEqual([automatic.id, notTranslated.id])
    expect(plan.skip.map((item) => item.id)).toEqual(
      expect.arrayContaining([edited.id, draft.id, withNewerDraft.id]),
    )

    // Dry-run wrote nothing.
    const jobsBefore = await payload.count({
      collection: 'payload-jobs',
      where: { taskSlug: { equals: 'translateListing' }, completedAt: { exists: false } },
    })
    expect(jobsBefore.totalDocs).toBe(0)

    clearFakeTranslations()
    await clearCollection(payload, 'translation-cache')
    const queued = await queueRetranslation(payload, plan)
    expect(queued).toBe(2)

    await payload.jobs.run()
    expect(fakeTranslations()).toHaveLength(2)

    const automaticEs = await payload.findByID({
      collection: 'listings',
      id: automatic.id,
      locale: 'es',
      fallbackLocale: false,
    })
    const notTranslatedEs = await payload.findByID({
      collection: 'listings',
      id: notTranslated.id,
      locale: 'es',
      fallbackLocale: false,
    })
    const editedEs = await payload.findByID({
      collection: 'listings',
      id: edited.id,
      locale: 'es',
      fallbackLocale: false,
    })
    expect(automaticEs.translationStatus).toBe('automatic')
    expect(notTranslatedEs.translationStatus).toBe('automatic')
    expect(editedEs.title).toBe('Parque Craig Ranch')
    expect(editedEs.translationStatus).toBe('edited')
  })

  it('skips Listings with a pending job, but re-queues one whose earlier job exhausted retries', async () => {
    const pending = await createListing({ title: 'Pending Park', slug: 'pending-park' })
    const failed = await createListing({ title: 'Failed Park', slug: 'failed-park' })

    // Exhaust retries on `failed` while leaving `pending` unfinished.
    await payload.delete({
      collection: 'payload-jobs',
      where: { taskSlug: { equals: 'translateListing' } },
    })
    await payload.jobs.queue({
      task: 'translateListing',
      input: { collection: 'listings', id: failed.id },
    })
    failFakeTranslations(new Error('API down'))
    for (let attempt = 0; attempt < 4; attempt++) {
      await payload.jobs.run()
    }
    clearFakeTranslations()

    await payload.jobs.queue({
      task: 'translateListing',
      input: { collection: 'listings', id: pending.id },
    })

    const plan = await planRetranslation(payload)
    expect(plan.queue.map((item) => item.id)).toEqual([failed.id])
    expect(plan.skip).toContainEqual(
      expect.objectContaining({ id: pending.id, reason: expect.stringMatching(/queued/i) }),
    )
  })

  it('filters to specific Listing IDs when given, reporting missing IDs as skipped', async () => {
    const first = await createListing({ title: 'First Park', slug: 'first-park' })
    const second = await createListing({ title: 'Second Park', slug: 'second-park' })
    await payload.jobs.run()

    const plan = await planRetranslation(payload, { ids: [second.id, 999999] })
    expect(plan.queue.map((item) => item.id)).toEqual([second.id])
    expect(plan.queue.map((item) => item.id)).not.toContain(first.id)
    expect(plan.skip).toContainEqual(
      expect.objectContaining({ id: 999999, reason: expect.stringMatching(/not found/i) }),
    )
  })
})
