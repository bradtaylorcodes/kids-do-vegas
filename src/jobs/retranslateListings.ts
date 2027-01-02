import type { Payload, TypedLocale, Where } from 'payload'

import type { TranslationStatus } from '../fields/translationStatus'
import type { Listing } from '../payload-types'
import { translatableText } from './translateListing'

export type QueuedRetranslation = {
  id: number
  title: string
  translationStatus: TranslationStatus
}

export type SkippedRetranslation = {
  id: number
  title: string
  reason: string
}

export type RetranslationPlan = {
  queue: QueuedRetranslation[]
  skip: SkippedRetranslation[]
}

/** Listing IDs that already have an unfinished `translateListing` job waiting to run or retry. */
const pendingTranslationIds = async (payload: Payload): Promise<Set<number>> => {
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: {
      and: [
        { taskSlug: { equals: 'translateListing' } },
        { completedAt: { exists: false } },
        { hasError: { not_equals: true } },
      ],
    },
    pagination: false,
    depth: 0,
  })
  const ids = new Set<number>()
  for (const job of docs) {
    const input = job.input as { collection?: unknown; id?: unknown } | null | undefined
    if (input?.collection === 'listings' && typeof input.id === 'number') {
      ids.add(input.id)
    }
  }
  return ids
}

/**
 * Decides which published Listings can be queued for automatic re-translation, without writing
 * anything. Skips Edited Listings, drafts, published Listings with a newer draft, and Listings
 * that already have a pending `translateListing` job.
 */
export const planRetranslation = async (
  payload: Payload,
  options: { ids?: number[]; includePending?: boolean } = {},
): Promise<RetranslationPlan> => {
  const requestedIds = options.ids?.length ? [...new Set(options.ids)] : undefined
  const where: Where | undefined = requestedIds ? { id: { in: requestedIds } } : undefined

  const read = (draft: boolean) =>
    payload.find({
      collection: 'listings',
      where,
      locale: 'en' as TypedLocale,
      fallbackLocale: false,
      depth: 0,
      draft,
      pagination: false,
      sort: 'id',
    })

  const [publishedResult, latestResult, pendingIds] = await Promise.all([
    read(false),
    read(true),
    options.includePending ? Promise.resolve(new Set<number>()) : pendingTranslationIds(payload),
  ])

  const latestById = new Map<number, Listing>(latestResult.docs.map((doc) => [doc.id, doc]))
  const foundIds = new Set<number>()

  const queue: QueuedRetranslation[] = []
  const skip: SkippedRetranslation[] = []

  for (const published of publishedResult.docs) {
    foundIds.add(published.id)
    const latest = latestById.get(published.id)
    const title = published.title || `#${published.id}`

    if (published._status !== 'published') {
      skip.push({ id: published.id, title, reason: 'Draft (not published)' })
      continue
    }
    if (latest?._status !== 'published') {
      skip.push({ id: published.id, title, reason: 'Has a newer draft' })
      continue
    }
    if (published.translationStatus === 'edited') {
      skip.push({ id: published.id, title, reason: 'Edited (never overwritten automatically)' })
      continue
    }
    if (pendingIds.has(published.id)) {
      skip.push({ id: published.id, title, reason: 'Translation job already queued' })
      continue
    }
    if (Object.keys(translatableText('listings', published)).length === 0) {
      skip.push({ id: published.id, title, reason: 'No English text to translate' })
      continue
    }

    queue.push({
      id: published.id,
      title,
      translationStatus: (published.translationStatus ?? 'not-translated') as TranslationStatus,
    })
  }

  for (const id of requestedIds ?? []) {
    if (!foundIds.has(id)) {
      skip.push({ id, title: `#${id}`, reason: 'Listing not found' })
    }
  }

  return { queue, skip }
}

/** Queues a `translateListing` job for every Listing in `plan.queue`. */
export const queueRetranslation = async (
  payload: Payload,
  plan: RetranslationPlan,
): Promise<number> => {
  for (const item of plan.queue) {
    await payload.jobs.queue({
      task: 'translateListing',
      input: { collection: 'listings', id: item.id },
    })
  }
  return plan.queue.length
}
