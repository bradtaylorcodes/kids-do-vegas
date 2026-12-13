import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { APIError, type DateField, type Endpoint, type Payload, type PayloadRequest } from 'payload'

import { dateInLasVegas } from './lasVegasTime'

/** Set in a write's `context` to set Last Verified to today. Only `markVerifiedToday` does. */
export const markVerifiedContextKey = 'markVerifiedToday'

/**
 * Today in Las Vegas, stored at noon UTC so the date reads the same in any US time zone, the
 * way the admin's day-only date picker stores a date.
 */
export const lastVerifiedToday = (now: Date = new Date()): string =>
  `${dateInLasVegas(now)}T12:00:00.000Z`

const isHandEntered = (source: unknown): boolean =>
  (source as { kind?: string } | undefined)?.kind === 'hand-entered'

/**
 * The date a person last confirmed a hand-entered Listing is accurate. It starts as the day
 * the Listing is created and changes only through "Mark verified today": every other write,
 * including an ordinary save from the admin, keeps the stored date whatever it sends.
 * Collected Listings have none.
 */
export const lastVerifiedField = (): DateField => ({
  name: 'lastVerified',
  label: 'Last Verified',
  type: 'date',
  admin: {
    position: 'sidebar',
    readOnly: true,
    date: { pickerAppearance: 'dayOnly', displayFormat: 'MMM d, yyyy' },
    description: 'The day you last checked this is accurate. Saving doesn’t change it.',
    condition: (data) => isHandEntered(data?.source),
    components: {
      afterInput: ['/components/admin/MarkVerifiedToday#MarkVerifiedToday'],
    },
  },
  hooks: {
    beforeChange: [
      ({ context, data, operation, originalDoc }) => {
        const source = data?.source ?? originalDoc?.source
        if (!isHandEntered(source)) return null
        if (operation === 'create' || context[markVerifiedContextKey]) return lastVerifiedToday()
        // A Listing the Editor has just taken over from a Collector starts out verified, like
        // a new one.
        return (originalDoc?.lastVerified as null | string | undefined) ?? lastVerifiedToday()
      },
    ],
  },
})

/**
 * Sets the Last Verified that visitors see on a published Listing whose latest version is an
 * unpublished draft. Payload keeps the published Listing in the main table and drafts only as
 * versions, so this writes the main table directly, in the write's transaction, leaving the
 * draft unpublished.
 */
const setPublishedLastVerified = async (
  payload: Payload,
  req: PayloadRequest | undefined,
  collection: ListingCollection,
  id: number | string,
  lastVerified: string,
): Promise<void> => {
  const adapter = payload.db as unknown as PostgresAdapter
  const transactionID = await req?.transactionID
  const db = (transactionID && adapter.sessions[transactionID]?.db) || adapter.drizzle
  await db.execute(
    sql`UPDATE ${sql.identifier(collection)} SET "last_verified" = ${lastVerified}
      WHERE "id" = ${id} AND "_status" = 'published'`,
  )
}

/** The collections whose records are Listings. */
export type ListingCollection = 'events' | 'resources'

/**
 * Records that a person checked a hand-entered Listing today: sets its Last Verified to today
 * and changes nothing else. A Listing with unpublished changes keeps them unpublished, and
 * both its draft and its published version get the new date. Refuses a collected Listing with
 * a 400.
 *
 * Pass the request to act as its user, with their access; without one, access isn't checked.
 */
export const markVerifiedToday = async ({
  payload,
  collection,
  id,
  req,
}: {
  payload: Payload
  collection: ListingCollection
  id: number | string
  req?: PayloadRequest
}) => {
  const access = req ? { req, overrideAccess: false } : {}
  const latest = await payload.findByID({ collection, id, draft: true, depth: 0, ...access })
  if (!isHandEntered(latest.source)) {
    throw new APIError('Only a hand-entered Listing has a Last Verified date.', 400)
  }
  const draft = latest._status === 'draft'
  const doc = await payload.update({
    collection,
    id,
    data: {},
    draft,
    context: { [markVerifiedContextKey]: true },
    ...access,
  })
  // Visitors see the published Listing, so give it the new date too.
  if (draft && doc.lastVerified) {
    await setPublishedLastVerified(payload, req, collection, id, doc.lastVerified)
  }
  return doc
}

/**
 * `POST /api/<collection>/:id/mark-verified`, behind the admin's "Mark verified today" button.
 * Acts with the signed-in user's access, so only the Editor can use it. Answers with the new
 * Last Verified and the Listing's new `updatedAt`.
 */
export const markVerifiedEndpoint = (collection: ListingCollection): Endpoint => ({
  path: '/:id/mark-verified',
  method: 'post',
  handler: async (req) => {
    const id = req.routeParams?.id
    if (typeof id !== 'string' && typeof id !== 'number') {
      throw new APIError('Which Listing?', 400)
    }
    const doc = await markVerifiedToday({ payload: req.payload, collection, id, req })
    return Response.json({ lastVerified: doc.lastVerified, updatedAt: doc.updatedAt })
  },
})
