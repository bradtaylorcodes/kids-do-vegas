import { APIError, type CollectionConfig } from 'payload'

import { isEditor } from '../access/isEditor'
import { slugField } from '../fields/slug'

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
    beforeDelete: [
      // Deleting it would leave its Resources without the Category they require.
      async ({ id, req }) => {
        const { totalDocs } = await req.payload.count({
          collection: 'resources',
          where: { category: { equals: id } },
          req,
        })
        if (totalDocs > 0) {
          throw new APIError(
            `This Category has ${totalDocs} Resource${totalDocs === 1 ? '' : 's'}. Move ${totalDocs === 1 ? 'it' : 'them'} to another Category before deleting it.`,
            409,
            undefined,
            true,
          )
        }
      },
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
