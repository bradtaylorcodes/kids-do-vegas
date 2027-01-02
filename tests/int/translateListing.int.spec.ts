import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { automaticTranslationContext } from '../../src/fields/translationStatus'
import { planRetranslation, queueRetranslation } from '../../src/jobs/requeueTranslations'
import type { Listing } from '../../src/payload-types'
import { referenceAmenities, referenceCategories } from '../../src/seed/reference'
import { translationInstructions } from '../../src/translation/anthropicTranslator'
import {
  clearFakeTranslations,
  failFakeTranslations,
  fakeTranslations,
  whileFakeTranslating,
} from '../../src/translation/fakeTranslator'
import { translationCacheKey } from '../../src/jobs/translateListing'
import { translatorFor } from '../../src/translation/translator'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let categoryId: number

const publishResource = (data: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      title: 'Cornerstone Park',
      description: 'A big park with a lake.',
      priceNote: 'Free entry',
      schedule: 'Every day, 6am–11pm',
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      kind: 'service',
      categories: [categoryId],
      _status: 'published',
      ...data,
    } as Listing,
    locale: 'en',
  })

const publishEvent = (data: Partial<Listing> = {}) =>
  payload.create({
    collection: 'listings',
    data: {
      kind: 'event',
      title: 'Baby Storytime',
      description: 'Songs and stories for babies.',
      priceNote: 'Free, no registration',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      _status: 'published',
      ...data,
    } as Listing,
    locale: 'en',
  })

const inSpanish = (id: number) =>
  payload.findByID({ collection: 'listings', id, locale: 'es', fallbackLocale: false })

const updateResource = (
  id: number,
  data: Partial<Listing>,
  locale: 'en' | 'es' = 'en',
  options: { draft?: boolean } = {},
) => payload.update({ collection: 'listings', id, data, locale, ...options })

const translateJobs = () =>
  payload.find({ collection: 'payload-jobs', where: { taskSlug: { equals: 'translateListing' } } })

/** What the cron-triggered runner does for jobs that are already queued. */
const runQueuedJobs = () => payload.jobs.run()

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

  it('translates a published Event too', async () => {
    const event = await publishEvent()

    await runQueuedJobs()

    const spanish = await payload.findByID({
      collection: 'listings',
      id: event.id,
      locale: 'es',
      fallbackLocale: false,
    })
    expect(spanish).toMatchObject({
      title: '[es] Baby Storytime',
      description: '[es] Songs and stories for babies.',
      priceNote: '[es] Free, no registration',
      translationStatus: 'automatic',
    })
  })

  it('does not translate drafts', async () => {
    const resource = await publishResource({ _status: 'draft' })
    await updateResource(resource.id, { title: 'Cornerstone Park & Lake' }, 'en', { draft: true })

    await runQueuedJobs()

    expect(fakeTranslations()).toEqual([])
    expect((await inSpanish(resource.id)).translationStatus).toBe('not-translated')
  })

  it('translates a draft once it is published', async () => {
    const resource = await publishResource({ _status: 'draft' })

    await updateResource(resource.id, { _status: 'published' })
    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({
      title: '[es] Cornerstone Park',
      translationStatus: 'automatic',
    })
  })

  it('re-translates an Automatic Listing when its English text changes', async () => {
    const resource = await publishResource()
    await runQueuedJobs()

    await updateResource(resource.id, { description: 'A big park with a lake and a splash pad.' })
    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({
      description: '[es] A big park with a lake and a splash pad.',
      translationStatus: 'automatic',
    })
    expect(fakeTranslations()).toHaveLength(2)
  })

  it('does not re-translate when a save leaves the English text alone', async () => {
    const resource = await publishResource()
    await runQueuedJobs()

    await updateResource(resource.id, { costTier: 'paid' })
    await runQueuedJobs()

    expect(fakeTranslations()).toHaveLength(1)
    expect((await translateJobs()).totalDocs).toBe(1)
  })

  it('clears the Spanish of a field whose English text was removed', async () => {
    const resource = await publishResource()
    await runQueuedJobs()

    await updateResource(resource.id, { priceNote: '' })
    await runQueuedJobs()

    const spanish = await inSpanish(resource.id)
    expect(spanish.priceNote ?? null).toBeNull()
    expect(fakeTranslations()[1]).not.toHaveProperty('priceNote')
  })

  it('never overwrites an Edited Listing', async () => {
    const resource = await publishResource()
    await runQueuedJobs()
    await updateResource(resource.id, { title: 'El Parque Cornerstone' }, 'es')

    await updateResource(resource.id, { title: 'Cornerstone Park & Lake' })
    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({
      title: 'El Parque Cornerstone',
      translationStatus: 'edited',
    })
    expect(fakeTranslations()).toHaveLength(1)
  })

  it('skips a Listing that became Edited after the job was queued', async () => {
    const resource = await publishResource()
    await updateResource(resource.id, { title: 'El Parque Cornerstone' }, 'es')

    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({
      title: 'El Parque Cornerstone',
      translationStatus: 'edited',
    })
    expect(fakeTranslations()).toEqual([])
  })

  it('skips a Listing that was unpublished after the job was queued', async () => {
    const resource = await publishResource()
    await updateResource(resource.id, { _status: 'draft' })

    await runQueuedJobs()

    expect(fakeTranslations()).toEqual([])
  })

  it('leaves the published Listing and a newer draft as they are', async () => {
    const resource = await publishResource()
    await updateResource(resource.id, { title: 'Secret Draft Title' }, 'en', { draft: true })

    await runQueuedJobs()

    const visible = await payload.find({
      collection: 'listings',
      overrideAccess: false,
      locale: 'en',
    })
    expect(visible.docs.map((doc) => doc.title)).toEqual(['Cornerstone Park'])
    const latest = await payload.findByID({
      collection: 'listings',
      id: resource.id,
      draft: true,
      locale: 'en',
    })
    expect(latest).toMatchObject({ title: 'Secret Draft Title', _status: 'draft' })

    await updateResource(resource.id, { _status: 'published' })
    await runQueuedJobs()

    expect((await inSpanish(resource.id)).title).toBe('[es] Secret Draft Title')
  })

  it('does not write an old translation over English that changed while translating', async () => {
    const resource = await publishResource()
    // The Editor changes the English, and that change's job finishes first.
    whileFakeTranslating(async () => {
      await updateResource(resource.id, { title: 'Cornerstone Park & Lake' })
      await runQueuedJobs()
    })

    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({
      title: '[es] Cornerstone Park & Lake',
      translationStatus: 'automatic',
    })
  })

  it('uses a translation another job cached while this one was translating', async () => {
    const resource = await publishResource()
    whileFakeTranslating(async (english) => {
      await payload.create({
        collection: 'translation-cache',
        data: {
          key: translationCacheKey(english, 'fake'),
          model: 'fake',
          spanish: { ...english, title: '[es] Parque Cornerstone' },
        },
      })
    })

    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({ translationStatus: 'automatic' })
    const [job] = (await translateJobs()).docs
    expect(job?.hasError).toBe(false)
    expect(job?.completedAt).toBeTruthy()
  })

  it('serves identical English text from the cache without calling the Translator', async () => {
    const first = await publishResource()
    await runQueuedJobs()
    await clearCollection(payload, 'listings')
    clearFakeTranslations()

    const second = await publishResource({ slug: 'cornerstone-park-again' })
    await runQueuedJobs()

    expect(fakeTranslations()).toEqual([])
    expect(first.id).not.toBe(second.id)
    expect(await inSpanish(second.id)).toMatchObject({
      title: '[es] Cornerstone Park',
      schedule: '[es] Every day, 6am–11pm',
      translationStatus: 'automatic',
    })
  })

  it('leaves the Listing Not translated when the Translator fails, and retries the job', async () => {
    failFakeTranslations(new Error('The Translator is down'))
    const resource = await publishResource()

    await runQueuedJobs()

    const untranslated = await inSpanish(resource.id)
    expect(untranslated.translationStatus).toBe('not-translated')
    expect(untranslated.title ?? null).toBeNull()
    const [failed] = (await translateJobs()).docs
    expect(failed?.log?.map((entry) => entry.state)).toEqual(['failed'])
    expect(JSON.stringify(failed?.log?.[0]?.error)).toContain('The Translator is down')

    clearFakeTranslations()
    await runQueuedJobs()

    expect(await inSpanish(resource.id)).toMatchObject({
      title: '[es] Cornerstone Park',
      translationStatus: 'automatic',
    })
    const [retried] = (await translateJobs()).docs
    expect(retried?.completedAt).toBeTruthy()
  })

  it('never translates its own write again', async () => {
    const resource = await publishResource()
    await runQueuedJobs()

    await payload.update({
      collection: 'listings',
      id: resource.id,
      data: { title: 'Parque Cornerstone' },
      locale: 'es',
      context: automaticTranslationContext,
    })
    await runQueuedJobs()

    expect((await translateJobs()).totalDocs).toBe(1)
  })
})

describe('the translation cache', () => {
  it('is never readable through the API', async () => {
    await publishResource()
    await runQueuedJobs()

    await expect(
      payload.find({ collection: 'translation-cache', overrideAccess: false }),
    ).rejects.toThrow()
  })
})

describe('without an ANTHROPIC_API_KEY in local development', () => {
  it('queues no translation and calls nothing', async () => {
    const fake = process.env.FAKE_TRANSLATOR
    delete process.env.FAKE_TRANSLATOR
    try {
      const resource = await publishResource()
      await runQueuedJobs()

      expect((await translateJobs()).totalDocs).toBe(0)
      expect((await inSpanish(resource.id)).translationStatus).toBe('not-translated')
    } finally {
      process.env.FAKE_TRANSLATOR = fake
    }
  })
})

describe('choosing the Translator', () => {
  it('uses the Anthropic API with Claude Haiku 5.5 when the key is set', () => {
    expect(translatorFor({ NODE_ENV: 'production', ANTHROPIC_API_KEY: 'sk-test' })?.model).toBe(
      'claude-haiku-5-5',
    )
  })

  it('uses the model TRANSLATION_MODEL names', () => {
    const env = { ANTHROPIC_API_KEY: 'sk-test', TRANSLATION_MODEL: 'claude-sonnet-5-5' }
    expect(translatorFor(env)?.model).toBe('claude-sonnet-5-5')
  })

  it('uses the fake Translator in tests, even with a key set', () => {
    expect(translatorFor({ FAKE_TRANSLATOR: '1', ANTHROPIC_API_KEY: 'sk-test' })?.model).toBe(
      'fake',
    )
  })

  it('has none in local development without a key, so nothing calls the API', () => {
    expect(translatorFor({ NODE_ENV: 'development' })).toBeUndefined()
  })

  it('fails every translation in production without a key', async () => {
    const translator = translatorFor({ NODE_ENV: 'production' })

    await expect(translator?.translate({ title: 'Cornerstone Park' })).rejects.toThrow(
      'ANTHROPIC_API_KEY',
    )
  })

  it('includes every reference Amenity and Category in the Anthropic instructions', () => {
    const translator = translatorFor({ NODE_ENV: 'production', ANTHROPIC_API_KEY: 'sk-test' })
    expect(translator?.instructions).toBe(translationInstructions)
    for (const term of [...referenceAmenities, ...referenceCategories]) {
      expect(translationInstructions).toContain(`${term.name.en} → ${term.name.es}`)
    }
  })

  it('changes the cache key when the instructions change', () => {
    const english = { title: 'Hartke Park', description: 'A skate park and a splash pad.' }
    expect(translationCacheKey(english, 'claude-haiku-5-5', 'old instructions')).not.toBe(
      translationCacheKey(english, 'claude-haiku-5-5', 'new instructions'),
    )
  })
})

describe('re-queuing Automatic Listings after an instructions change', () => {
  it('queues published Automatic Listings and skips Edited, drafts, newer drafts and already-queued ones', async () => {
    const automatic = await publishResource({ title: 'Hartke Park', slug: 'hartke-park' })
    const edited = await publishResource({ title: 'Craig Ranch', slug: 'craig-ranch' })
    const withNewerDraft = await publishResource({ title: 'Sunset Park', slug: 'sunset-park' })
    const draftOnly = await publishResource({
      title: 'Draft Park',
      slug: 'draft-park',
      _status: 'draft',
    })
    await runQueuedJobs()

    await updateResource(edited.id, { title: 'Craig Ranch (editado)' }, 'es')
    await updateResource(withNewerDraft.id, { title: 'Sunset Park Draft' }, 'en', { draft: true })
    clearFakeTranslations()

    const firstPlan = await planRetranslation(payload)
    expect(firstPlan.queue).toEqual([{ id: automatic.id, title: 'Hartke Park' }])
    expect(firstPlan.skip).toEqual([
      { id: withNewerDraft.id, title: 'Sunset Park', reason: 'Has a newer draft' },
    ])

    expect(await queueRetranslation(payload, firstPlan)).toBe(1)

    // Running again while the job is still pending skips the already-queued Listing.
    const secondPlan = await planRetranslation(payload)
    expect(secondPlan.queue).toEqual([])
    expect(secondPlan.skip).toContainEqual({
      id: automatic.id,
      title: 'Hartke Park',
      reason: 'Already queued',
    })

    // Passing explicit IDs reports why non-eligible Listings were skipped.
    const explicitPlan = await planRetranslation(payload, {
      ids: [edited.id, draftOnly.id, 999_999],
    })
    expect(explicitPlan.queue).toEqual([])
    expect(explicitPlan.skip).toEqual([
      { id: edited.id, title: 'Craig Ranch', reason: 'Edited by hand (never overwritten)' },
      { id: draftOnly.id, title: 'Draft Park', reason: 'Not published' },
      { id: 999_999, reason: 'Not found' },
    ])

    // Clearing the cache simulates a new instructions hash; running queued jobs re-translates
    // the Automatic Listing while leaving the Edited one untouched.
    await clearCollection(payload, 'translation-cache')
    await runQueuedJobs()

    expect(fakeTranslations()).toHaveLength(1)
    expect(fakeTranslations()[0]?.title).toBe('Hartke Park')
    expect(await inSpanish(automatic.id)).toMatchObject({
      title: '[es] Hartke Park',
      translationStatus: 'automatic',
    })
    expect(await inSpanish(edited.id)).toMatchObject({
      title: 'Craig Ranch (editado)',
      translationStatus: 'edited',
    })
  })
})
