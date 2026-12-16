import type { CollectionConfig } from 'payload'

import { isEditor } from '../access/isEditor'
import { slugField } from '../fields/slug'
import { countOf, refuseDeleteWhileUsed } from '../hooks/refuseDeleteWhileUsed'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'

export const Areas: CollectionConfig = {
  slug: 'areas',
  // A copy would need its own slug, and there is no field to give it one.
  disableDuplicate: true,
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
  },
  access: {
    read: () => true,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  hooks: {
    ...revalidatePublicPages(),
    beforeDelete: [
      // Postgres refuses this too, since a Location's Area can't be empty; this says why.
      refuseDeleteWhileUsed({
        by: 'locations',
        field: 'area',
        message: (count) =>
          `This Area has ${countOf(count, 'Location')}. Move ${count === 1 ? 'it' : 'them'} to another Area before deleting it.`,
      }),
    ],
  },
  fields: [
    {
      // Area names are place names, so they are not translated.
      name: 'name',
      type: 'text',
      required: true,
    },
    slugField(),
  ],
}
