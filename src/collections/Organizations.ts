import type { CollectionConfig } from 'payload'

import { isEditor } from '../access/isEditor'
import { websiteField } from '../fields/website'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'

export const Organizations: CollectionConfig = {
  slug: 'organizations',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'website', 'phone'],
  },
  hooks: revalidatePublicPages(),
  access: {
    read: () => true,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    {
      // An Organization's name is a proper name, so it is not translated.
      name: 'name',
      type: 'text',
      required: true,
    },
    websiteField(),
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
    },
  ],
}
