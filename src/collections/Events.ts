import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'
import type {
  CollectionConfig,
  DateField,
  DateFieldValidation,
  PayloadRequest,
  RelationshipFieldManyValidation,
  RelationshipFieldSingleValidation,
  Where,
} from 'payload'
import { validations } from 'payload'

import { isEditor, userIsEditor } from '../access/isEditor'
import { dateInLasVegas, lasVegasTimeZone } from '../fields/lasVegasTime'
import { listingFields } from '../fields/listing'
import type { PostgresSchemaHook } from '../fields/listingConstraints'
import { firstFreeSlug, slugify, type GenerateSlug } from '../fields/slug'
import { websiteField } from '../fields/website'
import { countOf } from '../hooks/refuseDeleteWhileUsed'

export const eventKinds = [
  { label: 'Special', value: 'special' },
  { label: 'Regular', value: 'regular' },
] as const

/** An Event with no Location and no parent Resource is Valley-wide. */
export const eventIsValleyWide = ({
  location,
  parentResource,
}: {
  location?: unknown
  parentResource?: unknown
}): boolean => idOf(location) === undefined && idOf(parentResource) === undefined

/** The ID in a relationship value, whether it holds the ID or the related record. */
const idOf = (value: unknown): number | string | undefined => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) return value
  if (value && typeof value === 'object' && 'id' in value) return idOf(value.id)
  return undefined
}

/** The IDs of a Resource's Locations, or undefined if there is no such Resource. */
const locationsOfResource = async (
  req: PayloadRequest,
  resource: number | string,
): Promise<(number | string)[] | undefined> => {
  const found = await req.payload.findByID({
    collection: 'resources',
    id: resource,
    select: { locations: true },
    depth: 0,
    disableErrors: true,
    overrideAccess: true,
    req,
  })
  if (!found) return undefined
  return (found.locations ?? []).flatMap((location) => idOf(location) ?? [])
}

const sameId = (a: number | string, b: number | string) => String(a) === String(b)

/**
 * An Event with a parent Resource takes place at one of that Resource's Locations, so it is
 * never Valley-wide. Without a parent Resource, any Location or none will do.
 */
const validateLocation: RelationshipFieldSingleValidation = async (value, options) => {
  const { siblingData, req } = options
  const parent = idOf((siblingData as { parentResource?: unknown }).parentResource)
  if (parent === undefined) return validations.relationship(value, options)
  const location = idOf(value)
  if (location === undefined) {
    return 'An Event with a parent Resource needs a Location: one of that Resource’s Locations.'
  }
  const allowed = await locationsOfResource(req, parent)
  if (!allowed) return 'The parent Resource no longer exists.'
  if (!allowed.some((id) => sameId(id, location))) {
    return 'Choose one of the parent Resource’s Locations, or remove the parent Resource.'
  }
  return validations.relationship(value, options)
}

/**
 * Refuses to take a Location off a Resource while its Events are there, since they must stay
 * at one of their parent Resource's Locations. Used by the Resources' `locations` field.
 */
export const keepLocationsOfEvents: RelationshipFieldManyValidation = async (value, options) => {
  const valid = await validations.relationship(value, options)
  const { id, req } = options
  if (valid !== true || id === undefined) return valid
  const kept = (Array.isArray(value) ? value : []).flatMap((location) => idOf(location) ?? [])
  const { totalDocs } = await req.payload.count({
    collection: 'events',
    where: {
      parentResource: { equals: id },
      location: kept.length > 0 ? { not_in: kept } : { exists: true },
    },
    overrideAccess: true,
    req,
  })
  if (totalDocs === 0) return true
  return `${countOf(totalDocs, 'Event')} of this Resource ${totalDocs === 1 ? 'is' : 'are'} at a Location you removed. Move ${totalDocs === 1 ? 'it' : 'them'} to another of its Locations first.`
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
 * that a published Event has its times, in Las Vegas time, and has a Location if it has a
 * parent Resource. Whether that Location is one
 * of the parent Resource's is checked on save (`validateLocation` and `keepLocationsOfEvents`):
 * Postgres can't, because Payload rewrites a Resource's Location links on every save. Runs as
 * the adapter's `afterSchemaInit`.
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
              parentLocationCheck: check(
                `${tableName}_parent_resource_location_check`,
                sql.raw(
                  `"_status" IS DISTINCT FROM 'published' OR "parent_resource_id" IS NULL OR "location_id" IS NOT NULL`,
                ),
              ),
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
    defaultColumns: ['title', 'startsAt', 'kind', '_status'],
  },
  // Drafts, and the revision history that comes with them.
  versions: { drafts: true },
  // Valley-wide is derived from these, so load them even when a query omits them.
  forceSelect: { location: true, parentResource: true },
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
      // A relationship picker searches its options as the Editor types.
      name: 'parentResource',
      label: 'Parent Resource',
      type: 'relationship',
      relationTo: 'resources',
      admin: { description: 'The Resource this Event belongs to, if any, like a library.' },
    },
    {
      name: 'location',
      type: 'relationship',
      relationTo: 'locations',
      validate: validateLocation,
      // With a parent Resource, the picker offers only that Resource's Locations.
      filterOptions: async ({ siblingData, req }) => {
        const parent = idOf((siblingData as { parentResource?: unknown }).parentResource)
        if (parent === undefined) return true
        return { id: { in: (await locationsOfResource(req, parent)) ?? [] } }
      },
      admin: {
        description:
          'With a parent Resource, choose one of its Locations. Without one, leave empty for a Valley-wide Event, such as an online one.',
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
        description: 'An Event with no Location and no parent Resource is Valley-wide.',
      },
      hooks: {
        afterRead: [({ siblingData }) => eventIsValleyWide(siblingData ?? {})],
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
