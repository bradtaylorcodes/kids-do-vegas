import { createHash } from 'node:crypto'

import { after } from 'next/server'
import type {
  CollectionAfterChangeHook,
  Payload,
  PayloadRequest,
  TaskConfig,
  TypedLocale,
} from 'payload'

import {
  automaticTranslationContext,
  isAutomaticTranslation,
} from '../fields/translationStatus'
import type { Event, Resource } from '../payload-types'
import { translatorFor, type ListingText, type Translator } from '../translation/translator'

/** The English text fields of each kind of Listing that automatic translation translates. */
export const translatableFields = {
  resources: ['title', 'description', 'priceNote', 'schedule'],
  events: ['title', 'description', 'priceNote'],
} as const satisfies Record<string, readonly string[]>

type ListingCollection = keyof typeof translatableFields
type Listing = Event | Resource

const listingCollections = Object.keys(translatableFields) as ListingCollection[]

/** A field's text, where empty text and no text are the same. */
const fieldText = (listing: Listing | undefined, name: string): string => {
  const value = (listing as unknown as Record<string, unknown> | undefined)?.[name]
  return typeof value === 'string' ? value : ''
}

/** The fields of a Listing that have English text, by name. */
const englishText = (collection: ListingCollection, listing: Listing): ListingText =>
  Object.fromEntries(
    translatableFields[collection]
      .map((name) => [name, fieldText(listing, name)] as const)
      .filter(([, text]) => text.trim() !== ''),
  )

/** Hash of the English fields plus the model: identical English text gets the same key. */
export const translationCacheKey = (english: ListingText, model: string): string =>
  createHash('sha256').update(JSON.stringify({ model, english })).digest('hex')

/** Throws unless the Spanish has text for every English field. */
const checkedSpanish = (english: ListingText, spanish: unknown): ListingText => {
  const given = (spanish ?? {}) as Record<string, unknown>
  const missing = Object.keys(english).filter(
    (name) => typeof given[name] !== 'string' || given[name].trim() === '',
  )
  if (missing.length > 0) throw new Error(`Translation is missing ${missing.join(', ')}`)
  return Object.fromEntries(Object.keys(english).map((name) => [name, given[name] as string]))
}

/** From the translation cache, or else from the Translator, stored in the cache. */
const spanishFor = async (
  req: PayloadRequest,
  translator: Translator,
  english: ListingText,
): Promise<{ spanish: ListingText; cached: boolean }> => {
  const key = translationCacheKey(english, translator.model)
  const { docs } = await req.payload.find({
    collection: 'translation-cache',
    where: { key: { equals: key } },
    limit: 1,
    req,
  })
  if (docs[0]) return { spanish: checkedSpanish(english, docs[0].spanish), cached: true }

  const spanish = checkedSpanish(english, await translator.translate(english))
  await req.payload.create({
    collection: 'translation-cache',
    data: { key, model: translator.model, spanish },
    req,
  })
  return { spanish, cached: false }
}

/** The published Listing in English, or undefined when it's gone or unpublished. */
const publishedListing = async (
  req: PayloadRequest,
  collection: ListingCollection,
  id: number,
): Promise<Listing | undefined> => {
  const listing = (await req.payload
    .findByID({
      collection,
      id,
      locale: 'en' as TypedLocale,
      fallbackLocale: false,
      depth: 0,
      draft: false,
      req,
    })
    .catch(() => undefined)) as Listing | undefined
  return listing?._status === 'published' ? listing : undefined
}

type TranslateListingInput = { collection: ListingCollection; id: number }
type TranslateListingOutput = { result: 'translated' | 'from-cache' | 'skipped' }

/**
 * Writes a published Listing's Spanish text, making it Automatic. Skips a Listing that is
 * Edited, unpublished or gone. Identical English text comes from the translation cache.
 * A failure throws, leaving the Listing as it was: the job is retried on the next runner
 * call, and the failure shows in Job Runs.
 */
export const translateListing: TaskConfig<{
  input: TranslateListingInput
  output: TranslateListingOutput
}> = {
  slug: 'translateListing',
  label: 'Translate Listing',
  retries: 3,
  inputSchema: [
    {
      name: 'collection',
      type: 'select',
      required: true,
      options: listingCollections,
    },
    { name: 'id', type: 'number', required: true },
  ],
  outputSchema: [
    {
      name: 'result',
      type: 'select',
      required: true,
      options: ['translated', 'from-cache', 'skipped'],
    },
  ],
  handler: async ({ input, req }) => {
    const translator = translatorFor()
    const { collection, id } = input
    const skipped = { output: { result: 'skipped' as const } }

    const listing = await publishedListing(req, collection, id)
    if (!translator || !listing || listing.translationStatus === 'edited') return skipped

    const english = englishText(collection, listing)
    const { spanish, cached } = await spanishFor(req, translator, english)

    // The Editor may have edited the Spanish, or unpublished, while it was translating.
    const current = await publishedListing(req, collection, id)
    if (!current || current.translationStatus === 'edited') return skipped

    // A field with no English text has no Spanish either.
    const data = Object.fromEntries(
      translatableFields[collection].map((name) => [name, spanish[name] ?? null]),
    )
    await req.payload.update({
      collection,
      id,
      data,
      locale: 'es' as TypedLocale,
      context: automaticTranslationContext,
      req,
    })
    return { output: { result: cached ? 'from-cache' : 'translated' } }
  },
}

const skipKey = 'skipAutomaticTranslation'

/**
 * Pass as a write's `context` to save a Listing without queuing automatic translation: the
 * sample seed does, so its Listings keep the Translation Status it gives them.
 */
export const skipAutomaticTranslationContext = { [skipKey]: true }

/** What `after` throws outside a Next request: in a seed, a script, or a test. */
const outsideRequest = (error: unknown) =>
  error instanceof Error && error.message.includes('`after` was called outside a request scope')

/**
 * Runs the job right after the response is sent, so saving stays fast. Outside a Next request
 * it stays queued for the next runner call.
 */
const runAfterResponse = (payload: Payload, id: number | string) => {
  try {
    after(async () => {
      await payload.jobs.runByID({ id, overrideAccess: true }).catch((error: unknown) => {
        payload.logger.error({ err: error, job: id }, 'Running translateListing failed')
      })
    })
  } catch (error) {
    if (!outsideRequest(error)) throw error
  }
}

/**
 * Queues a `translateListing` job when the Editor publishes a Listing, changes the English
 * text of a published one, or saves a published one that is still Not translated. Never for
 * drafts or Edited Listings, nor for automatic translation's own write or a write with
 * `skipAutomaticTranslationContext`. Without a Translator
 * (local development without a key), nothing is queued.
 */
export const queueTranslation: CollectionAfterChangeHook<Listing> = async ({
  collection,
  context,
  doc,
  previousDoc,
  req,
}) => {
  const slug = collection.slug as ListingCollection
  if (!(slug in translatableFields) || isAutomaticTranslation(context) || context[skipKey]) {
    return doc
  }
  if (doc._status !== 'published' || doc.translationStatus === 'edited') return doc
  if (!translatorFor()) return doc

  const wasPublished = previousDoc?._status === 'published'
  const englishChanged =
    req.locale === 'en' &&
    translatableFields[slug].some(
      (name) => fieldText(doc, name) !== fieldText(previousDoc, name),
    )
  if (wasPublished && doc.translationStatus === 'automatic' && !englishChanged) return doc

  const job = await req.payload.jobs.queue({
    task: 'translateListing',
    input: { collection: slug, id: doc.id },
    req,
  })
  runAfterResponse(req.payload, job.id)
  return doc
}
