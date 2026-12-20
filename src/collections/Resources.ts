import type { CollectionConfig } from 'payload'

import { isEditor, userIsEditor } from '../access/isEditor'
import { markVerifiedEndpoint } from '../fields/lastVerified'
import { listingFields } from '../fields/listing'
import type { PostgresSchemaHook } from '../fields/listingConstraints'
import { websiteField } from '../fields/website'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'
import { queueTranslation } from '../jobs/translateListing'

/** A Resource with no Locations is Valley-wide. */
export const isValleyWide = (locations: unknown): boolean =>
  !Array.isArray(locations) || locations.length === 0

/**
 * Makes Postgres refuse to delete a Category or Location that a Resource uses, rather than
 * clearing the required Category or quietly making the Resource Valley-wide. Payload's
 * default is to clear the link. Old revisions keep the default, so history never blocks a
 * delete. Runs as the adapter's `beforeSchemaInit`, when Payload's table definitions exist
 * but before they are built.
 */
export const restrictResourceLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const categoryColumn = adapter.rawTables.resources?.columns.category
  const locationsKey = adapter.rawTables.resources_rels?.foreignKeys?.locationsIdFk
  if (!categoryColumn?.reference || !locationsKey) {
    throw new Error('The Resources tables are not built the way restrictResourceLinks expects')
  }
  categoryColumn.reference.onDelete = 'restrict'
  locationsKey.onDelete = 'restrict'
  return schema
}

export const Resources: CollectionConfig = {
  slug: 'resources',
  // A copy would need its own slug, and there is no field to give it one.
  disableDuplicate: true,
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'costTier', 'translationStatus', '_status'],
  },
  endpoints: [markVerifiedEndpoint('resources')],
  // Drafts, and the revision history that comes with them.
  versions: { drafts: true },
  // Valley-wide is derived from the Locations, so load them even when a query omits them.
  forceSelect: { locations: true },
  hooks: {
    ...revalidatePublicPages(),
    afterChange: [...revalidatePublicPages().afterChange, queueTranslation],
  },
  access: {
    // Visitors see only published Resources; the Editor sees drafts too.
    read: ({ req }) => userIsEditor(req.user) || { _status: { equals: 'published' } },
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    ...listingFields(),
    {
      // A relationship picker searches its options as the Editor types.
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
    },
    {
      name: 'locations',
      type: 'relationship',
      relationTo: 'locations',
      hasMany: true,
      admin: { description: 'Leave empty for a Valley-wide Resource, such as a hotline.' },
    },
    {
      // Derived from the Locations whenever the Resource is read, so it is never stored.
      name: 'valleyWide',
      label: 'Valley-wide',
      type: 'checkbox',
      virtual: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'A Resource with no Locations is Valley-wide.',
      },
      hooks: {
        afterRead: [({ siblingData }) => isValleyWide(siblingData?.locations)],
      },
    },
    {
      name: 'schedule',
      type: 'textarea',
      localized: true,
      admin: { description: 'When it is open, like "2nd Saturday, 9–11am".' },
    },
    websiteField(),
    {
      name: 'phone',
      type: 'text',
    },
  ],
}
