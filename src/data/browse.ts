import { toYears } from '@/fields/ages'
import { dateInLasVegas, daysAfter, lasVegasTime } from '@/fields/lasVegasTime'
import type { Locale } from '@/i18n/routing'
import type { Amenity, Category, Listing, Location } from '@/payload-types'

import { cachedRead } from './cachedRead'
import { categoryOf, organizationNameOf, payload, translationStatusOf } from './relations'

export const getAreas = cachedRead(['areas'], async () => {
  const { docs } = await (
    await payload()
  ).find({ collection: 'areas', sort: 'name', pagination: false, depth: 0, overrideAccess: false })
  return docs.map(({ slug, name }) => ({ slug, name }))
})

const amenityOf = (value: number | Amenity) =>
  typeof value === 'object' ? [{ slug: value.slug, name: value.name }] : []

/** Every Category, with its parent's slug and the Amenities its Places can have. */
export const getCategories = cachedRead(['categories', 'amenities'], async (locale: Locale) => {
  const { docs } = await (
    await payload()
  ).find({
    collection: 'categories',
    locale,
    sort: 'id',
    pagination: false,
    depth: 1,
    overrideAccess: false,
  })
  return docs.map(({ slug, name, directories, parent, amenities }) => ({
    slug,
    name,
    directories,
    parent: typeof parent === 'object' ? (parent?.slug ?? null) : null,
    amenities: (amenities ?? []).flatMap(amenityOf),
  }))
})

type Season = NonNullable<Listing['season']>
/** A season as stored, or null for year-round. */
const seasonOf = (season: Season | null | undefined) =>
  season?.startMonth && season.startDay && season.endMonth && season.endDay
    ? {
        startMonth: season.startMonth,
        startDay: season.startDay,
        endMonth: season.endMonth,
        endDay: season.endDay,
      }
    : null

const categoryWithParent = (value: number | Category) =>
  typeof value === 'object'
    ? [
        {
          ...categoryOf(value)!,
          parent: typeof value.parent === 'object' ? (value.parent?.slug ?? null) : null,
        },
      ]
    : []

function summary(listing: Listing, locations: (number | Location)[]) {
  return {
    lastVerified: listing.lastVerified,
    title: listing.title,
    description: listing.description,
    organization: organizationNameOf(listing.organization),
    slug: listing.slug,
    kind: listing.kind,
    ageRange: toYears(listing.ageRange),
    ageMonths: { min: listing.ageRange.min, max: listing.ageRange.max },
    directories: listing.directories ?? null,
    categories: (listing.categories ?? []).flatMap(categoryWithParent),
    season: seasonOf(listing.season),
    amenities: (listing.amenities ?? []).flatMap(({ amenity, season }) =>
      amenityOf(amenity).map((a) => ({ ...a, season: seasonOf(season) })),
    ),
    free: listing.costTier === 'free',
    priceNote: listing.priceNote,
    translationStatus: translationStatusOf(listing.translationStatus),
    locations: locations.flatMap((location) => {
      if (typeof location === 'number') return []
      const area = typeof location.area === 'object' ? location.area : null
      return [{ id: location.id, name: location.name, area: area?.name, areaSlug: area?.slug }]
    }),
  }
}

export const getDirectoryListings = cachedRead(
  ['listings', 'categories', 'amenities', 'locations', 'areas', 'organizations'],
  async (locale: Locale) => {
    const { docs } = await (
      await payload()
    ).find({
      collection: 'listings',
      where: { kind: { not_equals: 'event' } },
      locale,
      depth: 2,
      pagination: false,
      overrideAccess: false,
    })
    return docs
      .map((resource) => summary(resource, resource.locations ?? []))
      .sort((a, b) => a.title.localeCompare(b.title, locale))
  },
)

/** Where to find every published Place and Service, for the sitemap. */
export const getListingLinks = cachedRead(['listings'], async () => {
  const { docs } = await (
    await payload()
  ).find({
    collection: 'listings',
    where: { kind: { not_equals: 'event' } },
    select: { kind: true, slug: true },
    sort: 'slug',
    pagination: false,
    depth: 0,
    overrideAccess: false,
  })
  return docs.flatMap(({ kind, slug }) => (kind === 'event' ? [] : [{ kind, slug }]))
})

// Cache by the local calendar window, not by the instant someone opened the page.
export const getEventsBetween = cachedRead(
  ['listings', 'categories', 'amenities', 'locations', 'areas', 'organizations'],
  async (locale: Locale, start: string, end?: string) => {
    const { docs } = await (
      await payload()
    ).find({
      collection: 'listings',
      locale,
      depth: 2,
      pagination: false,
      overrideAccess: false,
      sort: ['startsAt', 'id'],
      where: {
        kind: { equals: 'event' },
        endsAt: { greater_than: start },
        ...(end ? { startsAt: { less_than: end } } : {}),
      },
    })
    return docs.map((event) => ({
      ...summary(event, event.locations ?? []),
      eventKind: event.eventKind,
      startsAt: event.startsAt!,
      endsAt: event.endsAt!,
      id: event.id,
    }))
  },
  { expiresHourly: true },
)

export type AreaSummary = Awaited<ReturnType<typeof getAreas>>[number]
export type CategorySummary = Awaited<ReturnType<typeof getCategories>>[number]
export type DirectoryListing = Awaited<ReturnType<typeof getDirectoryListings>>[number]
export type EventSummary = Awaited<ReturnType<typeof getEventsBetween>>[number]

// Cache the day's candidates and remove ended Events at request time. `end` stops the window
// at an instant, such as midnight a week from today.
export async function upcomingEvents(locale: Locale, end?: string) {
  const now = new Date()
  const events = await getEventsBetween(
    locale,
    lasVegasTime(dateInLasVegas(now), '00:00').toISOString(),
    end,
  )
  return events.filter((event) => new Date(event.endsAt) > now)
}

// Like the calendar's All week view, only include starts on the seven local dates from today.
export async function getHomeEvents(locale: Locale, limit: number, now = new Date()) {
  const today = dateInLasVegas(now)
  const start = lasVegasTime(today, '00:00')
  const end = lasVegasTime(daysAfter(today, 7), '00:00')
  const candidates = await getEventsBetween(locale, start.toISOString(), end.toISOString())
  const specials = candidates.filter(
    (event) =>
      event.eventKind === 'special' &&
      new Date(event.startsAt) >= start &&
      new Date(event.endsAt) > now,
  )

  // Prefer distinct dates, then fill spare slots without changing chronological order.
  const picks = new Set<EventSummary>()
  let lastDate
  for (const event of specials) {
    if (picks.size === limit) break
    const date = dateInLasVegas(event.startsAt)
    if (date !== lastDate) picks.add(event)
    lastDate = date
  }
  for (const event of specials) {
    if (picks.size === limit) break
    picks.add(event)
  }
  return specials.filter((event) => picks.has(event))
}

// A missing Spanish introduction uses the Spanish template, never the English copy.
export const getCategoryDescription = cachedRead(
  ['categories'],
  async (locale: Locale, slug: string) => {
    const { docs } = await (
      await payload()
    ).find({
      collection: 'categories',
      locale,
      fallbackLocale: false,
      where: { slug: { equals: slug } },
      depth: 0,
      limit: 1,
      select: { description: true },
      overrideAccess: false,
    })
    return docs[0]?.description?.trim() || null
  },
)
