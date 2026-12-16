import type { CollectionConfig } from 'payload'

import { isEditor } from '../access/isEditor'
import { countOf, refuseDeleteWhileUsed } from '../hooks/refuseDeleteWhileUsed'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'

/**
 * A Google Maps directions link to an address. It opens the Maps app on phones and
 * the website elsewhere, and asks for the starting point there.
 */
export const directionsUrl = (address: string): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`

export const Locations: CollectionConfig = {
  slug: 'locations',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'address', 'area'],
  },
  // The Directions link is derived from the address, so load it even when a query omits it.
  forceSelect: { address: true },
  access: {
    read: () => true,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  hooks: {
    ...revalidatePublicPages(),
    beforeDelete: [
      // Removing a Resource's only Location would quietly make it Valley-wide, so the Editor
      // decides what each Resource becomes first. Postgres refuses this too.
      refuseDeleteWhileUsed({
        by: 'resources',
        field: 'locations',
        message: (count) =>
          `${countOf(count, 'Resource')} ${count === 1 ? 'is' : 'are'} at this Location. Remove it from ${count === 1 ? 'that Resource' : 'them'} before deleting it.`,
      }),
      // Likewise for an Event, which would otherwise quietly become Valley-wide.
      refuseDeleteWhileUsed({
        by: 'events',
        field: 'location',
        message: (count) =>
          `${countOf(count, 'Event')} ${count === 1 ? 'is' : 'are'} at this Location. Move ${count === 1 ? 'it' : 'them'} before deleting it.`,
      }),
    ],
  },
  fields: [
    {
      // Location names and addresses are not translated.
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'address',
      label: 'Street address',
      type: 'text',
      required: true,
      hooks: {
        // Trimmed, so an address of only spaces counts as missing.
        beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)],
      },
      admin: {
        description: 'The full address, like "1401 E Flamingo Rd, Las Vegas, NV 89119".',
      },
    },
    {
      // A relationship picker searches its options as the Editor types.
      name: 'area',
      type: 'relationship',
      relationTo: 'areas',
      required: true,
    },
    {
      // Derived from the address whenever the Location is read, so it is never stale.
      name: 'directions',
      label: 'Directions link',
      type: 'text',
      virtual: true,
      admin: {
        readOnly: true,
        description: 'Built from the street address. It appears once the Location is saved.',
      },
      hooks: {
        afterRead: [
          ({ siblingData }) =>
            typeof siblingData?.address === 'string' && siblingData.address.trim()
              ? directionsUrl(siblingData.address)
              : undefined,
        ],
      },
    },
  ],
}
