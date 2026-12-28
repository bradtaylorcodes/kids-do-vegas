import { APIError, type DateField, type Endpoint, type Payload, type PayloadRequest } from 'payload'

import { dateInLasVegas, dayOnly } from './lasVegasTime'
import { sourceKindOf } from './sourceKind'

/** Set in a write's `context` to set Last Verified to today. Only `markVerifiedToday` does. */
export const markVerifiedContextKey = 'markVerifiedToday'

/** Today in Las Vegas, as a Listing stores a date. */
export const lastVerifiedToday = (now: Date = new Date()): string => dayOnly(dateInLasVegas(now))

/** Whether a person checks this Listing. Collected ones are kept up to date by their Collector. */
const canBeVerified = (source: unknown): boolean =>
  ['hand-entered', 'researched'].includes(sourceKindOf(source) ?? '')

/**
 * The date a person last confirmed a Listing is accurate. For a hand-entered one it starts as
 * the day the Listing is created. A researched one starts without it, because no person may
 * have checked it. After that it changes only through "Mark verified today": every other write,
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
    condition: (data) => canBeVerified(data?.source),
    components: {
      afterInput: ['/components/admin/MarkVerifiedToday#MarkVerifiedToday'],
    },
  },
  hooks: {
    beforeChange: [
      ({ context, data, operation, originalDoc }) => {
        const source = data?.source ?? originalDoc?.source
        if (!canBeVerified(source)) return null
        const enteredNow = operation === 'create' && sourceKindOf(source) === 'hand-entered'
        if (enteredNow || context[markVerifiedContextKey]) return lastVerifiedToday()
        return (originalDoc?.lastVerified as null | string | undefined) ?? null
      },
    ],
  },
})

/** The collections whose records are Listings. */
export type ListingCollection = 'listings'

/**
 * Records that a person checked a Listing today: sets its Last Verified to today
 * and changes nothing else. A Listing with unpublished changes keeps them unpublished: the
 * new date goes on the draft, and visitors see it once the draft is published. Refuses a collected Listing with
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
  if (!canBeVerified(latest.source)) {
    throw new APIError('A collected Listing has no Last Verified date.', 400)
  }
  return payload.update({
    collection,
    id,
    data: {},
    draft: latest._status === 'draft',
    context: { [markVerifiedContextKey]: true },
    ...access,
  })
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
