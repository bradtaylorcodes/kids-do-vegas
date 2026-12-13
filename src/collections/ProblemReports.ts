import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'
import type { CollectionConfig, RelationshipField, RelationshipFieldValidation } from 'payload'
import { validations } from 'payload'

import { isEditor } from '../access/isEditor'
import type { PostgresSchemaHook } from '../fields/listingConstraints'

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

const isSet = (value: unknown): boolean => value !== null && value !== undefined && value !== ''

/** Postgres refuses the same, but this gives the Editor a clear message. */
const exactlyOneListing: RelationshipFieldValidation = (value, options) => {
  const { resource, event } = options.siblingData as { resource?: unknown; event?: unknown }
  if (!isSet(resource) && !isSet(event)) return 'Choose the Resource or Event this report is about.'
  if (isSet(resource) && isSet(event)) return 'Choose a Resource or an Event, not both.'
  return validations.relationship(value, options)
}

const listingField = (
  name: 'resource' | 'event',
  relationTo: 'resources' | 'events',
  description: string,
) =>
  ({
    name,
    type: 'relationship',
    relationTo,
    validate: exactlyOneListing,
    admin: { width: '50%', description },
  }) satisfies RelationshipField

/**
 * Makes Postgres delete a Listing's Problem Reports with it, on every write path, rather
 * than leaving reports about nothing. Runs as the adapter's `beforeSchemaInit`, like
 * `restrictResourceLinks`.
 */
export const cascadeProblemReportLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const columns = adapter.rawTables.problem_reports?.columns
  if (!columns?.resource?.reference || !columns.event?.reference) {
    throw new Error(
      'The Problem Reports table is not built the way cascadeProblemReportLinks expects',
    )
  }
  columns.resource.reference.onDelete = 'cascade'
  columns.event.reference.onDelete = 'cascade'
  return schema
}

/**
 * Postgres checks that every Problem Report links to exactly one Listing: a Resource or an
 * Event. Runs as the adapter's `afterSchemaInit`.
 */
export const problemReportConstraints: PostgresSchemaHook = ({ schema, extendTable }) => {
  const table = schema.tables.problem_reports as PgTableWithColumns<never> | undefined
  if (!table) throw new Error('The Problem Reports table is missing')
  extendTable({
    table,
    extraConfig: () => ({
      oneListingCheck: check(
        'problem_reports_one_listing_check',
        sql.raw('num_nonnulls("resource_id", "event_id") = 1'),
      ),
    }),
  })
  return schema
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
    defaultColumns: ['message', 'resource', 'event', 'reason', 'status', 'createdAt'],
  },
  // Open reports first (in the order of the statuses), newest first within each status.
  defaultSort: ['status', '-createdAt'],
  access: {
    read: isEditor,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    {
      type: 'row',
      fields: [
        listingField('resource', 'resources', 'The Resource this report is about, or…'),
        listingField('event', 'events', '…the Event it is about. Choose one, not both.'),
      ],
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
