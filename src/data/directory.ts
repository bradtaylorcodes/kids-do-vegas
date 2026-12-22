import {
  inDirectory,
  matches,
  paginate,
  type Directory,
  type Filters,
} from '@/components/browseFilters'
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
  const [resources, events, categories] = await Promise.all([
    getDirectoryListings(locale),
    upcomingEvents(locale),
    getCategories(locale),
  ])
  const amenities = amenityChoices(categories, path, filters.category, locale)
  const active = relevantFilters(filters, amenities)
  const matching = [...resources, ...events]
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
  path: Directory,
  selected: string,
  locale: Locale,
) {
  const chosen = categories.find((c) => c.slug === selected)
  const scope = chosen
    ? categories.filter(
        (c) => c.slug === chosen.slug || c.slug === chosen.parent || c.parent === chosen.slug,
      )
    : categories.filter((c) => inDirectory(c.directories, path))
  const amenities = new Map(scope.flatMap((c) => c.amenities).map((a) => [a.slug, a]))
  return [...amenities.values()].sort((a, b) => a.name.localeCompare(b.name, locale))
}

/** A GET form can submit the previous Category's checkboxes with a new Category. */
function relevantFilters(filters: Filters, choices: CategorySummary['amenities']) {
  const amenity = filters.amenity.filter((slug) => choices.some((choice) => choice.slug === slug))
  return { ...filters, amenity }
}
