import { APIError, type CollectionConfig } from 'payload'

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
  hooks: {
    beforeDelete: [
      // Postgres refuses this too, since a Location's Area can't be empty; this says why.
      async ({ id, req }) => {
        const { totalDocs } = await req.payload.count({
          collection: 'locations',
          where: { area: { equals: id } },
          req,
        })
        if (totalDocs > 0) {
          throw new APIError(
            `This Area has ${totalDocs} Location${totalDocs === 1 ? '' : 's'}. Move ${totalDocs === 1 ? 'it' : 'them'} to another Area before deleting it.`,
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
      // Area names are place names, so they are not translated.
      name: 'name',
      type: 'text',
      required: true,
    },
    slugField(),
  ],
}
