import type { CollectionConfig } from 'payload'
import { isEditor } from '../access/isEditor'
import { slugField } from '../fields/slug'
import { refuseDeleteWhileUsed } from '../hooks/refuseDeleteWhileUsed'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'

export const Amenities: CollectionConfig = {
  slug: 'amenities',
  disableDuplicate: true,
  admin: { useAsTitle: 'name' },
  access: { read: () => true, create: isEditor, update: isEditor, delete: isEditor },
  hooks: {
    ...revalidatePublicPages(),
    beforeDelete: [
      refuseDeleteWhileUsed({
        by: 'categories',
        field: 'amenities',
        message: () => 'Remove this Amenity from its Categories first.',
      }),
      refuseDeleteWhileUsed({
        by: 'listings',
        field: 'amenities.amenity',
        message: () => 'Remove this Amenity from its Places first.',
      }),
    ],
  },
  fields: [{ name: 'name', type: 'text', localized: true, required: true }, slugField()],
}
