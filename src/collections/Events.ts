import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'
import type { CollectionConfig, DateField, DateFieldValidation, Where } from 'payload'
import { validations } from 'payload'

import { isEditor, userIsEditor } from '../access/isEditor'
import { dateInLasVegas, lasVegasTimeZone } from '../fields/lasVegasTime'
import { markVerifiedEndpoint } from '../fields/lastVerified'
import { listingFields } from '../fields/listing'
import type { PostgresSchemaHook } from '../fields/listingConstraints'
import { firstFreeSlug, slugify, type GenerateSlug } from '../fields/slug'
import { websiteField } from '../fields/website'
import { revalidatePublicPages } from '../hooks/revalidatePublicPages'
import { queueTranslation } from '../jobs/translateListing'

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

/**
 * The title plus the Las Vegas date of the start, like "baby-storytime-2026-12-03", with
 * "-2", "-3" and so on for the same title on the same day. Waits for both.
 */
const titleAndDate: GenerateSlug = ({ data, req, collection, id }) => {
  const { title, startsAt } = data
  if (typeof title !== 'string' || !slugify(title)) return undefined
  if (typeof startsAt !== 'string' && !(startsAt instanceof Date)) return undefined
  // Leave a start that isn't a date to the field's own validation.
  if (!Number.isFinite(new Date(startsAt).getTime())) return undefined
  const base = `${slugify(title)}-${dateInLasVegas(startsAt)}`
  return firstFreeSlug({ req, collection, base, exceptId: id })
}

/**
 * Makes Postgres refuse to delete a Location that an Event uses, rather than quietly making
 * the Event Valley-wide. Old revisions keep Payload's default of clearing the link. Runs as
 * the adapter's `beforeSchemaInit`, like `restrictResourceLinks`.
 */
export const restrictEventLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const locationColumn = adapter.rawTables.events?.columns.location
  if (!locationColumn?.reference) {
    throw new Error('The Events table is not built the way restrictEventLinks expects')
  }
  locationColumn.reference.onDelete = 'restrict'
  return schema
}

/**
 * Postgres checks that every stored Event, including drafts, ends at or after its start, and
 * that a published Event has its times, in Las Vegas time. Runs as the adapter's
 * `afterSchemaInit`.
 */
export const eventConstraints: PostgresSchemaHook = ({ schema, extendTable }) => {
  const tables: [string, string][] = [
    ['events', ''],
    ['_events_v', 'version_'],
  ]
  for (const [tableName, prefix] of tables) {
    const table = schema.tables[tableName] as PgTableWithColumns<never> | undefined
    if (!table) throw new Error(`Event table ${tableName} is missing`)
    const column = (name: string) => `"${prefix}${name}"`
    extendTable({
      table,
      extraConfig: () => ({
        endsAfterStartCheck: check(
          `${tableName}_ends_after_start_check`,
          sql.raw(
            `${column('starts_at')} IS NULL OR ${column('ends_at')} IS NULL OR ${column('ends_at')} >= ${column('starts_at')}`,
          ),
        ),
        ...(prefix
          ? {}
          : {
              publishedTimesCheck: check(
                `${tableName}_published_times_check`,
                sql.raw(
                  `"_status" IS DISTINCT FROM 'published' OR ("starts_at" IS NOT NULL AND "startsat_tz" IS NOT NULL AND "ends_at" IS NOT NULL AND "endsat_tz" IS NOT NULL)`,
                ),
              ),
            }),
      }),
    })
  }
  return schema
}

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
  hooks: {
    ...revalidatePublicPages(),
    afterChange: [...revalidatePublicPages().afterChange, queueTranslation],
  },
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
