import type { CollectionConfig } from 'payload'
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

// A report cannot outlive its Listing, even when deletion bypasses Payload hooks.
export const cascadeProblemReportLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const column = adapter.rawTables.problem_reports?.columns.listing
  if (!column?.reference) throw new Error('Missing Problem Report Listing')
  column.reference.onDelete = 'cascade'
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
    defaultColumns: ['message', 'listing', 'reason', 'status', 'createdAt'],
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
      name: 'listing',
      type: 'relationship',
      relationTo: 'listings',
      required: true,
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
