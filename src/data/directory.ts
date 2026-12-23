import {
  categoryTabs,
  inCategory,
  inDirectory,
  matches,
  paginate,
  type Directory,
  type Filters,
} from '@/components/browseFilters'
import { dateInLasVegas, lasVegasTime } from '@/fields/lasVegasTime'
import type { Locale } from '@/i18n/routing'

import { getCategories, getDirectoryListings, upcomingEvents, type CategorySummary } from './browse'

export const directoryPageSize = 24

/**
 * One page of a Directory's matches, sorted by title in the page's language.
 *
 * Filtering runs in memory over the cached reads, not in the database query (#58). The
 * Directory is one cached read per language, refreshed by tag on every save (ADR 0004), so a
 * filter costs no query. In SQL, an Amenity's season would have to be checked on the same
 * array row as the Amenity, and keyword search would need accent folding and the synonyms in
 * `normalize`. Move it into the query if the cached reads grow past Next's 2 MB cache entry
 * limit, roughly a few thousand Listings.
 */
export async function searchDirectory(locale: Locale, path: Directory, filters: Filters, page = 1) {
  const [placesAndServices, events, categories] = await Promise.all([
    getDirectoryListings(locale),
    upcomingEvents(locale),
    getCategories(locale),
  ])
  const amenities = amenityChoices(categories, path, filters.category, locale)
  const active = relevantFilters(filters, amenities)
  const matching = [...placesAndServices, ...events]
    .filter((listing) => inDirectory(listing.directories, path) && matches(listing, active, path))
    .sort((a, b) => a.title.localeCompare(b.title, locale) || a.slug.localeCompare(b.slug))
  return {
    ...paginate(matching, page, directoryPageSize),
    total: matching.length,
    amenities,
    filters: active,
    removedAmenities: active.amenity.length !== filters.amenity.length,
    categories,
  }
}

/**
 * The Amenities worth offering as filters: those allowed in the chosen Category, its parent
 * and its children, or in any of the Directory's Categories. Playground features stay out
 * of health care.
 */
function amenityChoices(
  categories: CategorySummary[],
  path: Directory | null,
  selected: string,
  locale: Locale,
) {
  const chosen = categories.find((c) => c.slug === selected)
  const scope = chosen
    ? categories.filter(
        (c) => c.slug === chosen.slug || c.slug === chosen.parent || c.parent === chosen.slug,
      )
    : categories.filter((c) => path && inDirectory(c.directories, path))
  const amenities = new Map(scope.flatMap((c) => c.amenities).map((a) => [a.slug, a]))
  return [...amenities.values()].sort((a, b) => a.name.localeCompare(b.name, locale))
}

/** A GET form can submit the previous Category's checkboxes with a new Category. */
function relevantFilters(filters: Filters, choices: CategorySummary['amenities']) {
  const amenity = filters.amenity.filter((slug) => choices.some((choice) => choice.slug === slug))
  return { ...filters, amenity }
}

/** Category destinations span both Directories. Count each Listing once, even when
 * both a parent and child match. Keep empty tabs only if filters emptied them. */
export async function searchCategory(locale: Locale, slug: string, filters: Filters) {
  const [categories, placesAndServices, events] = await Promise.all([
    getCategories(locale),
    getDirectoryListings(locale),
    upcomingEvents(locale),
  ])
  const amenities = amenityChoices(categories, null, slug, locale)
  const active = relevantFilters(filters, amenities)
  const categoryListings = [...placesAndServices, ...events].filter((listing) =>
    inCategory(listing, slug),
  )
  const groups = categoryTabs
    .map((tab) => {
      const all = categoryListings.filter((listing) => tab === listing.kind + 's')
      const listings = all.filter((listing) => matches(listing, active))
      // The cached reads are alphabetical for Places and Services and chronological for Events.
      const preview =
        tab === 'events'
          ? listings.slice(0, 3)
          : [...listings]
              .sort((a, b) => (b.lastVerified ?? '').localeCompare(a.lastVerified ?? ''))
              .slice(0, 3)
      return { tab, listings, preview, available: all.length > 0 }
    })
    .filter((group) => group.available)
  return {
    groups,
    amenities,
    filters: active,
    total: groups.reduce((sum, g) => sum + g.listings.length, 0),
  }
}

/** Across both Directories, keep Valley-wide help separate from local results. */
export async function searchArea(locale: Locale, slug: string, filters: Filters, page = 1) {
  // Today and the next 13 Las Vegas calendar days, even across a clock change.
  const end = new Date(dateInLasVegas(new Date()))
  end.setUTCDate(end.getUTCDate() + 14)
  const [listings, events] = await Promise.all([
    getDirectoryListings(locale),
    upcomingEvents(locale, lasVegasTime(end.toISOString().slice(0, 10), '00:00').toISOString()),
  ])
  const local = (listing: (typeof listings)[number]) =>
    listing.locations.some((location) => location.areaSlug === slug)
  const matching = listings.filter((listing) => matches(listing, filters))
  return {
    local: paginate(matching.filter(local), page, directoryPageSize),
    valley: matching.filter((listing) => !listing.locations.length),
    events: events
      .filter((event) => event.eventKind === 'special' && local(event) && matches(event, filters))
      .slice(0, 6),
  }
}
