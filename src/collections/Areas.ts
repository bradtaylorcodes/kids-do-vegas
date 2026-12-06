import type { CollectionConfig } from 'payload'

import { isEditor } from '../access/isEditor'
import { slugField } from '../fields/slug'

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
