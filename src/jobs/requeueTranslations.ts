import type { Payload, TypedLocale } from 'payload'

import type { Listing } from '../payload-types'

export type RetranslationTarget = { id: number; title: string }
export type SkippedRetranslation = { id: number; title?: string; reason: string }
export type RetranslationPlan = {
  queue: RetranslationTarget[]
  skip: SkippedRetranslation[]
}

const pendingListingIds = async (payload: Payload): Promise<Set<number>> => {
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
    const input = job.input as { collection?: string; id?: number } | null | undefined
    if (input?.collection === 'listings' && typeof input.id === 'number') ids.add(input.id)
  }
  return ids
}

const readListing = (payload: Payload, id: number, draft: boolean): Promise<Listing | undefined> =>
  payload
    .findByID({
      collection: 'listings',
      id,
      locale: 'en' as TypedLocale,
      fallbackLocale: false,
      depth: 0,
      draft,
    })
    .catch(() => undefined) as Promise<Listing | undefined>

/**
 * Finds published Automatic Listings that are safe to re-translate (not Edited, no newer draft,
 * and not already queued). When `ids` is given, checks only those Listings and records why any
 * were skipped; otherwise checks every published Automatic Listing.
 */
export const planRetranslation = async (
  payload: Payload,
  options: { ids?: number[] } = {},
): Promise<RetranslationPlan> => {
  const pending = await pendingListingIds(payload)
  const queue: RetranslationTarget[] = []
  const skip: SkippedRetranslation[] = []

  const candidates: { id: number; published?: Listing }[] = options.ids
    ? await Promise.all(
        [...new Set(options.ids)].map(async (id) => ({
          id,
          published: await readListing(payload, id, false),
        })),
      )
    : (
        await payload.find({
          collection: 'listings',
          where: {
            and: [
              { _status: { equals: 'published' } },
              { translationStatus: { equals: 'automatic' } },
            ],
          },
          locale: 'en' as TypedLocale,
          fallbackLocale: false,
          pagination: false,
          depth: 0,
          sort: 'id',
        })
      ).docs.map((published) => ({ id: published.id, published }))

  for (const { id, published } of candidates) {
    if (!published) {
      skip.push({ id, reason: 'Not found' })
      continue
    }
    if (published._status !== 'published') {
      skip.push({ id, title: published.title, reason: 'Not published' })
      continue
    }
    if (published.translationStatus === 'edited') {
      skip.push({ id, title: published.title, reason: 'Edited by hand (never overwritten)' })
      continue
    }
    if (published.translationStatus !== 'automatic') {
      skip.push({ id, title: published.title, reason: `Status is ${published.translationStatus}` })
      continue
    }
    const latest = await readListing(payload, id, true)
    if (latest?._status !== 'published') {
      skip.push({ id, title: published.title, reason: 'Has a newer draft' })
      continue
    }
    if (pending.has(id)) {
      skip.push({ id, title: published.title, reason: 'Already queued' })
      continue
    }
    queue.push({ id, title: published.title })
  }

  return { queue, skip }
}

/** Queues a `translateListing` job for every Listing in the plan. */
export const queueRetranslation = async (
  payload: Payload,
  plan: RetranslationPlan,
): Promise<number> => {
  for (const { id } of plan.queue) {
    await payload.jobs.queue({
      task: 'translateListing',
      input: { collection: 'listings', id },
    })
  }
  return plan.queue.length
}
