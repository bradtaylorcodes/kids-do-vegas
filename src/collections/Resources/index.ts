import type { CollectionConfig } from 'payload'

import { isEditor, userIsEditor } from '../../access/isEditor'
import { markVerifiedEndpoint } from '../../fields/lastVerified'
import { listingFields } from '../../fields/listing'
import { websiteField } from '../../fields/website'

/** A Resource with no Locations is Valley-wide. */
export const isValleyWide = (locations: unknown): boolean =>
  !Array.isArray(locations) || locations.length === 0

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
