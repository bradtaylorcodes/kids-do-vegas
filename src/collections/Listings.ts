import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'
import type { CollectionConfig, DateField, DateFieldValidation, Where } from 'payload'
import { validations } from 'payload'

import { isEditor, userIsEditor } from '../access/isEditor'
import type { Listing } from '../payload-types'
import { classificationFields, classify, checkTranslatedDetails } from '../fields/classification'
import { evidenceField } from '../fields/evidence'
import { dateInLasVegas, lasVegasTimeZone } from '../fields/lasVegasTime'
import { markVerifiedEndpoint } from '../fields/lastVerified'
import { listingFields } from '../fields/listing'
import type { PostgresSchemaHook } from '../fields/listingConstraints'
import { firstFreeSlug, slugify, type GenerateSlug } from '../fields/slug'
import { websiteField } from '../fields/website'
import { listingHooks } from '../hooks/listingHooks'

export const eventKinds = [
  { label: 'Special', value: 'special' },
  { label: 'Regular', value: 'regular' },
] as const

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
  index: true,
  admin: {
    condition: (data) => data.kind === 'event',
    width: '50%',
    date: { pickerAppearance: 'dayAndTime' },
  },
  validate: (value, options) => {
    if ((options.data as Listing).kind === 'event' && !value)
      return 'An Event needs a start and end.'
    return validate ? validate(value, options) : validations.date(value, options)
  },

  // Payload stores the instant plus the time zone it was entered in, in `<name>_tz`. Las Vegas
  // time is the only choice, so the admin enters it and Postgres refuses any other.
  timezone: {
    defaultTimezone: lasVegasTimeZone,
    supportedTimezones: [{ label: 'Las Vegas (Pacific)', value: lasVegasTimeZone }],
  },
})

/**
 * The title plus the Las Vegas date of the start, like "baby-storytime-2026-12-03", with
 * "-2", "-3" and so on for the same title on the same day. Waits for both.
 */
const titleAndDate: GenerateSlug = ({ data, req, collection, id }) => {
  const { title, startsAt } = data
  if (typeof title !== 'string' || !slugify(title)) return undefined
  if (data.kind !== 'event') return slugify(title)
  if (typeof startsAt !== 'string' && !(startsAt instanceof Date)) return undefined
  // Leave a start that isn't a date to the field's own validation.
  if (!Number.isFinite(new Date(startsAt).getTime())) return undefined
  const base = `${slugify(title)}-${dateInLasVegas(startsAt)}`
  return firstFreeSlug({ req, collection, base, exceptId: id })
}

/**
 * Postgres checks that every stored Event, including drafts, ends at or after its start, and
 * that a published Event has its times, in Las Vegas time. Runs as the adapter's
 * `afterSchemaInit`.
 */
export const eventConstraints: PostgresSchemaHook = ({ schema, extendTable }) => {
  const tables: [string, string][] = [
    ['listings', ''],
    ['_listings_v', 'version_'],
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
                  `"kind" IS DISTINCT FROM 'event' OR "_status" IS DISTINCT FROM 'published' OR ("starts_at" IS NOT NULL AND "startsat_tz" IS NOT NULL AND "ends_at" IS NOT NULL AND "endsat_tz" IS NOT NULL)`,
                ),
              ),
            }),
      }),
    })
  }
  return schema
}

/** Prevent Category or Location deletion from silently changing a live Listing's scope. */
export const restrictListingLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const keys = adapter.rawTables.listings_rels?.foreignKeys
  if (!keys?.locationsIdFk || !keys.categoriesIdFk) throw new Error('Missing Listing relationships')
  keys.locationsIdFk.onDelete = 'restrict'
  keys.categoriesIdFk.onDelete = 'restrict'
  return schema
}

/** Visitors can read published Listings unless the Editor hid the Event. */
const visibleToVisitors: Where = {
  and: [{ _status: { equals: 'published' } }, { 'overrides.hidden': { not_equals: true } }],
}

export const Listings: CollectionConfig = {
  slug: 'listings',
  // Published slugs are immutable, so a duplicate could never acquire its own URL.
  disableDuplicate: true,
  versions: { drafts: true },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'categories', 'directories', 'translationStatus', '_status'],
  },
  endpoints: [markVerifiedEndpoint('listings')],
  forceSelect: { locations: true },
  hooks: { ...listingHooks(), beforeChange: [classify] },
  access: {
    read: ({ req }) => userIsEditor(req.user) || visibleToVisitors,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    {
      name: 'kind',
      hooks: { beforeChange: [checkTranslatedDetails] },
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Place', value: 'place' },
        { label: 'Service', value: 'service' },
        { label: 'Event', value: 'event' },
      ],
    },
    ...listingFields({ generateSlug: titleAndDate }),
    ...classificationFields,
    {
      name: 'valleyWide',
      label: 'Valley-wide',
      type: 'checkbox',
      virtual: true,
      admin: { position: 'sidebar', readOnly: true },
      hooks: { afterRead: [({ siblingData }) => !siblingData?.locations?.length] },
    },
    {
      name: 'schedule',
      type: 'textarea',
      localized: true,
      admin: { condition: (data) => data.kind === 'service' || Boolean(data.schedule) },
    },
    websiteField(),
    { name: 'phone', type: 'text' },
    {
      type: 'row',
      fields: [timeField('startsAt', 'Starts'), timeField('endsAt', 'Ends', endsAfterStart)],
    },
    {
      type: 'collapsible',
      label: 'Event details',
      admin: { condition: (data) => data.kind === 'event' },
      fields: [
        websiteField({
          name: 'registrationUrl',
          label: 'Registration or info URL',
          description: 'Where parents sign up or find out more.',
        }),
        {
          name: 'eventKind',
          label: 'Special or Regular',
          type: 'select',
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
    },
    // Last, so a researched Listing's long list doesn't push its own fields down.
    evidenceField(),
  ],
}
