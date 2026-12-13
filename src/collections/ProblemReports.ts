import type {
  CollectionBeforeDeleteHook,
  CollectionConfig,
  RelationshipFieldValidation,
} from 'payload'
import { validations } from 'payload'

import { isEditor } from '../access/isEditor'

export const problemReportReasons = [
  { label: 'Closed', value: 'closed' },
  { label: 'Wrong time', value: 'wrong-time' },
  { label: 'Wrong price', value: 'wrong-price' },
  { label: 'Other', value: 'other' },
] as const

export const problemReportStatuses = [
  { label: 'Open', value: 'open' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Dismissed', value: 'dismissed' },
] as const

/** The collections a Problem Report can link to. */
const listingCollections = ['resources', 'events'] as const

/**
 * Deletes a Listing's Problem Reports along with it. Postgres would only clear the link,
 * leaving reports about nothing that the Editor could no longer save. Runs before the
 * delete, while the link still exists, in the same transaction. Add it to the
 * `beforeDelete` hooks of every collection a Problem Report can link to.
 */
export const deleteProblemReports: CollectionBeforeDeleteHook = async ({ collection, id, req }) => {
  await req.payload.delete({
    collection: 'problem-reports',
    where: {
      and: [
        { 'listing.relationTo': { equals: collection.slug } },
        { 'listing.value': { equals: id } },
      ],
    },
    req,
  })
}

/** Payload's own check accepts a link to any collection, so also refuse other collections. */
const linksToListing: RelationshipFieldValidation = (value, options) => {
  const relationTo =
    value && typeof value === 'object' && 'relationTo' in value ? value.relationTo : undefined
  if (relationTo !== undefined && !(listingCollections as readonly string[]).includes(relationTo)) {
    return 'A Problem Report must link to a Resource or an Event.'
  }
  return validations.relationship(value, options)
}

/**
 * A visitor's report that a Listing is wrong or closed. M1 adds only the Editor's inbox;
 * the public form and the email to the Editor come in M2. Only the Editor can see reports,
 * since they can hold the visitor's email.
 */
export const ProblemReports: CollectionConfig = {
  slug: 'problem-reports',
  labels: { singular: 'Problem Report', plural: 'Problem Reports' },
  admin: {
    useAsTitle: 'message',
    defaultColumns: ['message', 'listing', 'reason', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: {
    read: isEditor,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    {
      name: 'listing',
      type: 'relationship',
      relationTo: [...listingCollections],
      required: true,
      validate: linksToListing,
    },
    {
      name: 'reason',
      type: 'select',
      required: true,
      options: [...problemReportReasons],
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      admin: { description: 'Optional. Only you can see it.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      options: [...problemReportStatuses],
      admin: { position: 'sidebar' },
    },
  ],
}
