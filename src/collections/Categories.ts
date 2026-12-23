import type { CollectionConfig, RelationshipFieldSingleValidation } from 'payload'
import { isEditor } from '../access/isEditor'
import { directoryOptions, idOf } from '../fields/classification'
import { slugField } from '../fields/slug'
import { refuseDeleteWhileUsed } from '../hooks/refuseDeleteWhileUsed'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'
import { checkCategoryChange } from '../hooks/checkCategoryChange'

const revalidate = revalidatePublicPages()
export const Categories: CollectionConfig = {
  slug: 'categories',
  // The read-only slug cannot be changed on a duplicate.
  disableDuplicate: true,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'parent', 'directories'] },
  access: { read: () => true, create: isEditor, update: isEditor, delete: isEditor },
  hooks: {
    ...revalidate,
    afterChange: [checkCategoryChange, ...revalidate.afterChange],
    beforeDelete: [
      refuseDeleteWhileUsed({
        by: 'listings',
        field: 'categories',
        message: () => 'Move this Category’s Listings first.',
      }),
      refuseDeleteWhileUsed({
        by: 'categories',
        field: 'parent',
        message: () => 'Move this Category’s children first.',
      }),
    ],
  },
  fields: [
    { name: 'name', type: 'text', localized: true, required: true },
    { name: 'description', type: 'textarea', localized: true },
    slugField(),
    {
      name: 'directories',
      type: 'select',
      required: true,
      defaultValue: 'family',
      options: directoryOptions,
    },
    {
      name: 'parent',
      index: true,
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: ({ id }) => ({
        parent: { exists: false },
        ...(id ? { id: { not_equals: id } } : {}),
      }),
      validate: (async (value, { req, id }) => {
        if (!value) return true
        const parent = idOf(value as number)
        if (parent === Number(id)) return 'A Category cannot be its own parent.'
        const doc = await req.payload.findByID({
          collection: 'categories',
          id: parent,
          depth: 0,
          req,
        })
        if (
          doc.parent ||
          (id &&
            (
              await req.payload.count({
                collection: 'categories',
                where: { parent: { equals: id } },
                req,
              })
            ).totalDocs)
        )
          return 'Only two levels of Categories are allowed.'
        return true
      }) satisfies RelationshipFieldSingleValidation,
    },
    {
      name: 'amenities',
      type: 'relationship',
      hasMany: true,
      relationTo: 'amenities',
      admin: { description: 'Available to Places in this Category and its children.' },
    },
  ],
}
