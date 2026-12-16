import type { CollectionConfig } from 'payload'

import { isEditor } from '../access/isEditor'
import { slugField } from '../fields/slug'
import { countOf, refuseDeleteWhileUsed } from '../hooks/refuseDeleteWhileUsed'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'

export const Categories: CollectionConfig = {
  slug: 'categories',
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
      // Its Resources require a Category, and Postgres refuses this too.
      refuseDeleteWhileUsed({
        by: 'resources',
        field: 'category',
        message: (count) =>
          `This Category has ${countOf(count, 'Resource')}. Move ${count === 1 ? 'it' : 'them'} to another Category before deleting it.`,
      }),
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
    },
    slugField(),
  ],
}
