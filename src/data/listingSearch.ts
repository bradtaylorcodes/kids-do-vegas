/**
 * Every way a page searches Listings. Each search takes the page's URL query and returns the
 * matching Listings with the filters it applied, so a page only shows what comes back.
 *
 * Filtering runs in memory over the cached reads, not in the database query (#58). The
 * Listings are one cached read per language, refreshed by tag on every save (ADR 0004), so a
 * filter costs no query. In SQL, an Amenity's season would have to be checked on the same
 * array row as the Amenity, and keyword search would need accent folding and the synonyms in
 * `normalize`. Move it into the query if the cached reads grow past Next's 2 MB cache entry
 * limit, roughly a few thousand Listings.
 */
import { ageGroups, type AgeGroup } from '@/fields/ages'
import { dateInLasVegas, daysAfter, lasVegasTime } from '@/fields/lasVegasTime'
import type { Locale } from '@/i18n/routing'

import {
  getCategories,
  getDirectoryListings,
  upcomingEvents,
  type CategorySummary,
  type DirectoryListing,
  type EventSummary,
} from './browse'
import { inDirectory, type Directory } from './directories'

export const directoryPageSize = 24
const eventsPageSize = 8

/** A page's URL query, as Next gives it. */
export type Query = Record<string, string | string[] | undefined>

const first = (query: Query, key: string) => [query[key]].flat()[0]?.trim() ?? ''
const all = (query: Query, key: string) =>
  [query[key]].flat().flatMap((value) => value?.trim() || [])

/** The filters each page has controls for. It ignores the rest, which it couldn't show. */
const pageFilters = {
  directory: ['q', 'category', 'area', 'age', 'match', 'amenity', 'date', 'free'],
  category: ['q', 'area', 'age', 'match', 'amenity', 'date', 'free'],
  area: ['age', 'match', 'free'],
  events: ['q', 'area', 'age', 'match', 'free', 'day'],
}

function readFilters(page: keyof typeof pageFilters, asked: Query) {
  const query: Query = Object.fromEntries(pageFilters[page].map((key) => [key, asked[key]]))
  const ages = all(query, 'age')
  const match = first(query, 'match')
  const date = first(query, 'date')
  return {
    q: first(query, 'q'),
    category: first(query, 'category'),
    area: first(query, 'area'),
    // Only named groups, youngest first, each once. Ignore old numeric age parameters.
    age: ageGroups.filter(({ key }) => ages.includes(key)),
    // Empty means the page's default, so a link to another Directory takes that one's.
    match: (match === 'all' || match === 'any' ? match : '') as 'all' | 'any' | '',
    amenity: [...new Set(all(query, 'amenity'))],
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) ? date : '',
    free: first(query, 'free') === '1' ? '1' : '',
    day: first(query, 'day'),
  }
}

export type Filters = ReturnType<typeof readFilters>

/**
 * Whether several ages must all fit a Listing or any one is enough. Parents planning an
 * outing need something for every child, while family support may be for one (ADR 0005).
 */
export const defaultMatch = (path: unknown): 'all' | 'any' =>
  path === '/resources' ? 'any' : 'all'

/** One page of results, with the page number kept in range. */
function paginate<T>(items: T[], query: Query, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const page = Math.min(pages, Math.max(1, Math.floor(Number(first(query, 'page'))) || 1))
  return { items: items.slice((page - 1) * size, page * size), page, pages }
}

/** One page of a Directory's matches, sorted by title in the page's language. */
export async function searchDirectory(locale: Locale, path: Directory, query: Query) {
  const [placesAndServices, events, categories] = await Promise.all([
    getDirectoryListings(locale),
    upcomingEvents(locale),
    getCategories(locale),
  ])
  const asked = readFilters('directory', query)
  const amenities = amenityChoices(categories, path, asked.category, locale)
  const filters = relevantFilters(asked, amenities)
  const matching = [...placesAndServices, ...events]
    .filter((listing) => inDirectory(listing.directories, path) && matches(listing, filters, path))
    .sort((a, b) => a.title.localeCompare(b.title, locale) || a.slug.localeCompare(b.slug))
  return {
    ...paginate(matching, query, directoryPageSize),
    total: matching.length,
    amenities,
    filters,
    removedAmenities: filters.amenity.length !== asked.amenity.length,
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

const categoryTabs = ['places', 'services', 'events'] as const
export type CategoryTab = (typeof categoryTabs)[number]

/**
 * A Category across both Directories: a preview of each kind of Listing, and a page of the
 * kind in the query's `tab`. Count each Listing once, even when both a parent and child
 * match. Keep empty tabs only if filters emptied them.
 */
export async function searchCategory(locale: Locale, slug: string, query: Query) {
  const [categories, placesAndServices, events] = await Promise.all([
    getCategories(locale),
    getDirectoryListings(locale),
    upcomingEvents(locale),
  ])
  const amenities = amenityChoices(categories, null, slug, locale)
  const filters = relevantFilters(readFilters('category', query), amenities)
  const inThisCategory = [...placesAndServices, ...events].filter((listing) =>
    inCategory(listing, slug),
  )
  const found = categoryTabs.flatMap((tab) => {
    const available = inThisCategory.filter((listing) => tab === listing.kind + 's')
    return available.length
      ? [{ tab, listings: available.filter((listing) => matches(listing, filters)) }]
      : []
  })
  const selected = found.find(({ tab }) => tab === first(query, 'tab'))
  return {
    groups: found.map(({ tab, listings }) => ({
      tab,
      total: listings.length,
      // The cached reads are alphabetical for Places and Services and chronological for Events.
      preview: (tab === 'events'
        ? listings
        : [...listings].sort((a, b) => (b.lastVerified ?? '').localeCompare(a.lastVerified ?? ''))
      ).slice(0, 3),
    })),
    selected: selected && {
      tab: selected.tab,
      ...paginate(selected.listings, query, directoryPageSize),
    },
    amenities,
    filters,
    total: found.reduce((sum, { listings }) => sum + listings.length, 0),
  }
}

/** Across both Directories, keep Valley-wide help separate from local results. */
export async function searchArea(locale: Locale, slug: string, query: Query) {
  // Today and the next 13 Las Vegas calendar days, even across a clock change.
  const end = daysAfter(dateInLasVegas(new Date()), 14)
  const [listings, events] = await Promise.all([
    getDirectoryListings(locale),
    upcomingEvents(locale, lasVegasTime(end, '00:00').toISOString()),
  ])
  const filters = readFilters('area', query)
  const local = (listing: Listing) =>
    listing.locations.some((location) => location.areaSlug === slug)
  const matching = listings.filter((listing) => matches(listing, filters))
  return {
    filters,
    local: paginate(matching.filter(local), query, directoryPageSize),
    valley: matching.filter((listing) => !listing.locations.length),
    events: events
      .filter((event) => event.eventKind === 'special' && local(event) && matches(event, filters))
      .slice(0, 6),
  }
}

/** One page of upcoming Events in order, on the query's `day`: a date, `weekend` or `week`. */
export async function searchEvents(locale: Locale, query: Query, now = new Date()) {
  const today = dateInLasVegas(now)
  const days = Array.from({ length: 7 }, (_, i) => daysAfter(today, i))
  const weekday = (date: string) => new Date(date).getUTCDay()
  const weekend =
    weekday(today) === 0 ? [today] : days.filter((date) => [0, 6].includes(weekday(date)))

  const asked = readFilters('events', query)
  const choices: Record<string, string[]> = {
    weekend,
    week: days,
    ...Object.fromEntries(days.map((date) => [date, [date]])),
  }
  // Any other day, such as one that has passed, shows every upcoming Event.
  const day = Object.hasOwn(choices, asked.day) ? asked.day : ''
  const filters = { ...asked, day }
  const chosen = choices[day] ?? []
  const events = (await upcomingEvents(locale, undefined, now)).filter(
    (event) =>
      (!chosen.length || chosen.some((date) => runsOn(event, date))) && matches(event, filters),
  )
  return {
    ...paginate(events, query, eventsPageSize),
    filters,
    /** The seven dates to choose from, starting today. */
    days,
  }
}

type Listing = DirectoryListing | EventSummary
type Season = Listing['season']

/** Whether a `YYYY-MM-DD` date falls in an annual season. Null is year-round. */
function inSeason(season: Season, date: string) {
  if (!season) return true
  const day = (month: number, date: number) => month * 100 + date
  const [, month, date_] = date.split('-').map(Number)
  const today = day(month, date_)
  const start = day(season.startMonth, season.startDay)
  const end = day(season.endMonth, season.endDay)
  // A season that spans New Year ends before it starts.
  return start <= end ? today >= start && today <= end : today >= start || today <= end
}

/** Whether an Event runs on a Las Vegas date. One that ends at midnight ends the day before. */
function runsOn({ startsAt, endsAt }: EventSummary, date: string) {
  const start = dateInLasVegas(startsAt)
  const end = dateInLasVegas(new Date(new Date(endsAt).getTime() - 1))
  return date === start || (start < date && date <= end)
}

/** Whether a Listing is open or on, as far as seasons and Event dates tell, on a date. */
const onDate = (listing: Listing, date: string) =>
  'startsAt' in listing ? runsOn(listing, date) : inSeason(listing.season, date)

const inCategory = (listing: Listing, slug: string) =>
  listing.categories.some((c) => c.slug === slug || c.parent === slug)

function matches(listing: Listing, filters: Filters, path?: Directory) {
  const { area, free, age, q, date } = filters
  // Daily hours are only shown, never matched: they can't promise a place is open.
  if (date && !onDate(listing, date)) return false
  // An Amenity out of season on the date doesn't count, but the Listing still can.
  const amenities = listing.amenities.filter((a) => !date || inSeason(a.season, date))
  if (filters.amenity.some((slug) => !amenities.some((a) => a.slug === slug))) return false
  if (filters.category && !inCategory(listing, filters.category)) return false
  if (q) {
    let text = normalize(
      [
        listing.title,
        listing.description,
        listing.organization,
        ...listing.categories.map((c) => c.name),
        ...amenities.map((a) => a.name),
        ...listing.locations.flatMap((location) => [location.name, location.area]),
      ].join(' '),
    )
    // A park may advertise its seasonal features in its description, too.
    if (date) {
      for (const amenity of listing.amenities) {
        if (!inSeason(amenity.season, date)) text = text.replaceAll(normalize(amenity.name), ' ')
      }
    }
    if (
      !normalize(q)
        .split(/\s+/)
        .every((word) => text.includes(word))
    )
      return false
  }
  if (free && !listing.free) return false
  if (area && listing.locations.length && !listing.locations.some((l) => l.areaSlug === area))
    return false
  if (!age.length) return true
  const fits = ({ min, max }: AgeGroup) =>
    listing.ageMonths.min <= max && listing.ageMonths.max >= min
  return (filters.match || defaultMatch(path)) === 'all' ? age.every(fits) : age.some(fits)
}

// Match common activity names even when the Listing uses a different form.
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\b(swimming|swim|pools?|natacion|piscinas?)\b/g, 'swim')
    .replace(/\b(libraries|library|bibliotecas?)\b/g, 'library')
    .replace(/\b(parks?|parques?)\b/g, 'park')
    .replace(/\b(museums?|museos?)\b/g, 'museum')
    .replace(/\b(storytimes?|cuentos|cuentacuentos)\b/g, 'storytime')
