import type { ArrayField, FieldAccess } from 'payload'

import { userIsEditor } from '../access/isEditor'
import { isResearched } from './sourceKind'

/**
 * The Editor's rules for public parks (`factsByRule` in `src/batches/claims.ts`), and their
 * decision about one Listing (`editorDecided` in its batch file).
 */
export const evidenceRules = [
  { label: 'Free, because no official page mentions a fee', value: 'free-unless-fee-stated' },
  { label: 'All Ages, because no official page limits ages', value: 'all-ages-unless-stated' },
  { label: 'The usual splash pad season, because no page gives one', value: 'splash-pad-season' },
  { label: 'Your decision, because no official page says', value: 'editor-decided' },
] as const

const editorOnly: FieldAccess = ({ req }) => userIsEditor(req.user)
/** Only the import writes evidence, through the Local API, which skips access. */
const nobody: FieldAccess = () => false

/**
 * Where each fact of a researched Listing came from: a quote from a source, or a rule or
 * decision of the Editor's. Quotes are other sites' words, so visitors never see it: field access keeps it out of
 * the public API, its versions, filters and sorting. It describes the Listing as it was imported,
 * and doesn't follow later edits.
 */
export const evidenceField = (): ArrayField => ({
  name: 'evidence',
  type: 'array',
  labels: { singular: 'Fact', plural: 'Facts' },
  access: { read: editorOnly, create: nobody, update: nobody },
  admin: {
    condition: (data) => isResearched(data?.source),
    initCollapsed: true,
    description: 'Where each fact came from when this was imported. Visitors never see this.',
    components: { RowLabel: '/components/admin/EvidenceLabel#EvidenceLabel' },
  },
  fields: [
    { name: 'fact', type: 'text', required: true },
    { name: 'value', type: 'text', required: true },
    {
      name: 'rule',
      label: 'Rule or decision',
      type: 'select',
      options: [...evidenceRules],
      admin: {
        condition: (_, row) => Boolean(row?.rule),
        description: 'Filled in by you or a rule you approved. No page says it.',
      },
    },
    { name: 'quote', type: 'textarea', admin: { condition: (_, row) => !row?.rule } },
    {
      name: 'url',
      label: 'Source URL',
      type: 'text',
      admin: { condition: (_, row) => !row?.rule },
    },
    {
      name: 'readOn',
      label: 'Read on',
      type: 'date',
      admin: {
        condition: (_, row) => !row?.rule,
        date: { pickerAppearance: 'dayOnly', displayFormat: 'MMM d, yyyy' },
      },
    },
  ],
})
