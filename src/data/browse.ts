import { dateInLasVegas, lasVegasTime } from '@/fields/lasVegasTime'
import type { Locale } from '@/i18n/routing'
import type { Event, Location, Resource } from '@/payload-types'

import { cachedRead } from './cachedRead'
import { categoryOf, organizationNameOf, payload, translationStatusOf } from './relations'

export const getAreas = cachedRead(['areas'], async () => {
  const { docs } = await (
    await payload()
  ).find({ collection: 'areas', sort: 'name', pagination: false, depth: 0, overrideAccess: false })
  return docs.map(({ slug, name }) => ({ slug, name }))
})

export const getCategories = cachedRead(['categories'], async (locale: Locale) => {
  const { docs } = await (
    await payload()
  ).find({
    collection: 'categories',
    locale,
    sort: 'id',
    pagination: false,
    depth: 0,
    overrideAccess: false,
  })
  return docs.map(({ slug, name }) => ({ slug, name }))
})

function summary(listing: Event | Resource, locations: (number | Location)[]) {
  return {
    title: listing.title,
    description: listing.description,
    organization: organizationNameOf(listing.organization),
    slug: listing.slug,
    ageRange: listing.ageRange,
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

export const getResourceDirectory = cachedRead(
  ['resources', 'categories', 'locations', 'areas', 'organizations'],
  async (locale: Locale) => {
    const { docs } = await (
      await payload()
    ).find({ collection: 'resources', locale, depth: 2, pagination: false, overrideAccess: false })
    return docs
      .map((resource) => ({
        ...summary(resource, resource.locations ?? []),
        category: categoryOf(resource.category),
      }))
      .sort((a, b) => a.title.localeCompare(b.title, locale))
  },
)

// Cache by the local calendar window, not by the instant someone opened the page.
export const getEventsBetween = cachedRead(
  ['events', 'locations', 'areas', 'organizations'],
  async (locale: Locale, start: string, end?: string) => {
    const { docs } = await (
      await payload()
    ).find({
      collection: 'events',
      locale,
      depth: 2,
      pagination: false,
      overrideAccess: false,
      sort: ['startsAt', 'id'],
      where: { endsAt: { greater_than: start }, ...(end ? { startsAt: { less_than: end } } : {}) },
    })
    return docs.map((event) => ({
      ...summary(event, event.location ? [event.location] : []),
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      id: event.id,
    }))
  },
)

export type AreaSummary = Awaited<ReturnType<typeof getAreas>>[number]
export type CategorySummary = Awaited<ReturnType<typeof getCategories>>[number]
export type ResourceSummary = Awaited<ReturnType<typeof getResourceDirectory>>[number]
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
