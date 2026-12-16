import type { CollectionConfig, DateField, DateFieldValidation, Where } from 'payload'
import { validations } from 'payload'

import { isEditor, userIsEditor } from '../../access/isEditor'
import { lasVegasTimeZone } from '../../fields/lasVegasTime'
import { markVerifiedEndpoint } from '../../fields/lastVerified'
import { listingFields } from '../../fields/listing'
import { websiteField } from '../../fields/website'
import { titleAndDate } from './slug'

export const eventKinds = [
  { label: 'Special', value: 'special' },
  { label: 'Regular', value: 'regular' },
] as const

/** An Event with no Location is Valley-wide. */
export const eventIsValleyWide = (location: unknown): boolean => idOf(location) === undefined

/** The ID in a relationship value, whether it holds the ID or the related record. */
const idOf = (value: unknown): number | string | undefined => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) return value
  if (value && typeof value === 'object' && 'id' in value) return idOf(value.id)
  return undefined
}

const endsAfterStart: DateFieldValidation = (value, options) => {
  const valid = validations.date(value, options)
  if (valid !== true) return valid
  const { startsAt } = options.siblingData as { startsAt?: Date | string | null }
  if (value && startsAt && new Date(value) < new Date(startsAt)) {
    return 'The end must be at or after the start.'
  }
  return true
}

const timeField = (
  name: 'startsAt' | 'endsAt',
  label: string,
  validate?: DateFieldValidation,
): DateField => ({
  name,
  label,
  type: 'date',
  required: true,
  ...(validate ? { validate } : {}),
  admin: {
    width: '50%',
    date: { pickerAppearance: 'dayAndTime' },
  },
  // Payload stores the instant plus the time zone it was entered in, in `<name>_tz`. Las Vegas
  // time is the only choice, so the admin enters it and Postgres refuses any other.
  timezone: {
    defaultTimezone: lasVegasTimeZone,
    supportedTimezones: [{ label: 'Las Vegas (Pacific)', value: lasVegasTimeZone }],
    required: true,
  },
})

/** What visitors may see: published Events the Editor hasn't hidden. */
const visibleToVisitors: Where = {
  and: [{ _status: { equals: 'published' } }, { 'overrides.hidden': { not_equals: true } }],
}

export const Events: CollectionConfig = {
  slug: 'events',
  // A copy would need its own slug, and there is no field to give it one.
  disableDuplicate: true,
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'startsAt', 'kind', 'translationStatus', '_status'],
  },
  endpoints: [markVerifiedEndpoint('events')],
  // Drafts, and the revision history that comes with them.
  versions: { drafts: true },
  // Valley-wide is derived from the Location, so load it even when a query omits it.
  forceSelect: { location: true },
  access: {
    // Visitors see only published Events the Editor hasn't hidden; the Editor sees them all.
    read: ({ req }) => userIsEditor(req.user) || visibleToVisitors,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    ...listingFields({ generateSlug: titleAndDate }),
    {
      type: 'row',
      fields: [timeField('startsAt', 'Starts'), timeField('endsAt', 'Ends', endsAfterStart)],
    },
    {
      name: 'location',
      type: 'relationship',
      relationTo: 'locations',
      admin: {
        description: 'Leave empty for a Valley-wide Event, such as an online one.',
      },
    },
    {
      // Derived whenever the Event is read, so it is never stored.
      name: 'valleyWide',
      label: 'Valley-wide',
      type: 'checkbox',
      virtual: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'An Event with no Location is Valley-wide.',
      },
      hooks: {
        afterRead: [({ siblingData }) => eventIsValleyWide(siblingData?.location)],
      },
    },
    websiteField({
      name: 'registrationUrl',
      label: 'Registration or info URL',
      description: 'Where parents sign up or find out more.',
    }),
    {
      name: 'kind',
      label: 'Special or Regular',
      type: 'select',
      required: true,
      defaultValue: 'special',
      options: [...eventKinds],
      admin: {
        position: 'sidebar',
        description: 'Regular is for routine Events, like weekly storytime.',
      },
    },
    {
      // The Collector (M3) leaves these as the Editor set them.
      name: 'overrides',
      label: 'Editor overrides',
      type: 'group',
      admin: {
        position: 'sidebar',
        description: 'A Collector never changes what you set here.',
      },
      fields: [
        {
          name: 'kind',
          label: 'Keep Special or Regular as I set it',
          type: 'checkbox',
          defaultValue: false,
        },
        {
          name: 'hidden',
          label: 'Hide from visitors',
          type: 'checkbox',
          defaultValue: false,
        },
      ],
    },
  ],
}
