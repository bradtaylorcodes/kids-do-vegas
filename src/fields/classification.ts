import type { CollectionBeforeChangeHook, Field, PayloadRequest } from 'payload'
import { ValidationError } from 'payload'

import type { Category, Listing } from '../payload-types'

export const directoryOptions = [
  { label: 'Things to Do', value: 'outings' },
  { label: 'Family Resources', value: 'family' },
  { label: 'Both', value: 'both' },
]

export const idOf = <T extends { id: number }>(value: number | T) =>
  typeof value === 'number' ? value : value.id

const categoriesFor = async (req: PayloadRequest, ids: number[]) => {
  if (!ids.length) return []
  const { docs } = await req.payload.find({
    req,
    collection: 'categories',
    where: { id: { in: ids } },
    pagination: false,
    depth: 1,
  })
  return docs
}

const eligible = (categories: Category[]) => {
  const all = categories.flatMap((c) =>
    c.parent && typeof c.parent === 'object' ? [c, c.parent] : [c],
  )
  return new Set(all.flatMap((c) => (c.amenities ?? []).map(idOf)))
}

function invalid(path: string, message: string): never {
  throw new ValidationError({ errors: [{ path, message }] })
}

type Season = NonNullable<Listing['season']>
function validateSeason(season: Season | null | undefined, path: string) {
  if (!season) return
  const { startMonth, startDay, endMonth, endDay } = season
  if ([startMonth, startDay, endMonth, endDay].every((v) => v == null)) return
  for (const [month, day] of [
    [startMonth, startDay],
    [endMonth, endDay],
  ]) {
    if (
      !month ||
      !day ||
      !Number.isInteger(month) ||
      !Number.isInteger(day) ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > new Date(Date.UTC(2000, month, 0)).getUTCDate()
    )
      invalid(
        path,
        'Enter both month/day pairs using valid calendar dates, or clear all four fields.',
      )
  }
}

export const classify: CollectionBeforeChangeHook<Listing> = async ({ data, originalDoc, req }) => {
  const listing = { ...originalDoc, ...data }
  const categories = await categoriesFor(req, (listing.categories ?? []).map(idOf))
  const inherited = new Set(categories.map((c) => c.directories))
  data.directories =
    listing.directoryOverride ||
    (inherited.size > 1 ? 'both' : (categories[0]?.directories ?? null))
  if (listing.kind !== 'event') data.overrides = { hidden: false, kind: false }
  if (listing.kind === 'place') {
    validateSeason(listing.season, 'season')
    const allowed = eligible(categories)
    for (const [i, row] of (listing.amenities ?? []).entries()) {
      validateSeason(row.season, `amenities.${i}.season`)
      if (row.amenity && !allowed.delete(idOf(row.amenity)))
        invalid(
          `amenities.${i}.amenity`,
          'Choose a unique Amenity allowed by the selected Categories.',
        )
    }
  } else if (
    listing.amenities?.length ||
    listing.hours ||
    Object.values(listing.season ?? {}).some((v) => v != null)
  ) {
    invalid('kind', 'Only a Place can have Amenities, a season or daily hours.')
  }
  return data
}

const season = (): Field => ({
  type: 'group',
  name: 'season',
  admin: { description: 'Leave blank for year-round. Dates are inclusive and may span New Year.' },
  fields: [
    {
      type: 'row',
      fields: ['startMonth', 'startDay', 'endMonth', 'endDay'].map((name) => ({
        type: 'number',
        name,
        min: 1,
        max: name.endsWith('Month') ? 12 : 31,
        admin: { step: 1 },
      })),
    },
  ],
})

export const classificationFields: Field[] = [
  {
    name: 'categories',
    type: 'relationship',
    relationTo: 'categories',
    hasMany: true,
    validate: (value, { data }) =>
      (data as Listing).kind === 'event' ||
      Boolean(value?.length) ||
      'Choose at least one Category.',
  },
  {
    name: 'directoryOverride',
    type: 'select',
    options: directoryOptions,
    admin: {
      position: 'sidebar',
      description: 'Clear this override to inherit placement from Categories.',
    },
  },
  {
    name: 'directories',
    label: 'Effective Directories',
    type: 'select',
    options: directoryOptions,
    index: true,
    admin: { position: 'sidebar', readOnly: true },
  },
  {
    name: 'locations',
    type: 'relationship',
    relationTo: 'locations',
    hasMany: true,
    validate: (value, { data }) => {
      const kind = (data as Listing).kind
      const count = value?.length ?? 0
      if (kind === 'place' && count !== 1) return 'A Place needs exactly one Location.'
      if (kind === 'event' && count > 1) return 'An Event can have at most one Location.'
      return true
    },
  },
  {
    type: 'collapsible',
    label: 'Place details',
    admin: { condition: (data) => data.kind === 'place' },
    fields: [
      season(),
      { name: 'hours', type: 'textarea', localized: true, label: 'Daily hours' },
      {
        name: 'amenities',
        type: 'array',
        fields: [
          {
            name: 'amenity',
            index: true,
            type: 'relationship',
            relationTo: 'amenities',
            required: true,
            filterOptions: async ({ data, req }) => ({
              id: {
                in: [...eligible(await categoriesFor(req, (data.categories ?? []).map(idOf)))],
              },
            }),
          },
          season(),
        ],
      },
    ],
  },
]
