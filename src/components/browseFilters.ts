import type { EventSummary, DirectoryListing } from '@/data/browse'
import { dateInLasVegas } from '@/fields/lasVegasTime'

/** Age Groups as ranges of whole months, matched by overlap with a Listing's range. */
export const ageGroups = [
  { key: 'baby', min: 0, max: 11 },
  { key: 'toddler', min: 12, max: 35 },
  { key: 'preschool', min: 36, max: 59 },
  { key: 'elementary', min: 60, max: 119 },
  { key: 'tween', min: 120, max: 155 },
  { key: 'teen', min: 156, max: 227 },
] as const

export type AgeGroup = (typeof ageGroups)[number]

export type Query = Record<string, string | string[] | undefined>

export function readFilters(query: Query) {
  const first = (key: string) => [query[key]].flat()[0]?.trim() ?? ''
  const all = (key: string) => [query[key]].flat().flatMap((value) => value?.trim() || [])
  const ages = all('age')
  const match = first('match')
  const date = first('date')
  return {
    q: first('q'),
    category: first('category'),
    area: first('area'),
    // Only named groups, youngest first, each once. Ignore old numeric age parameters.
    age: ageGroups.filter(({ key }) => ages.includes(key)),
    match: (match === 'all' || match === 'any' ? match : '') as 'all' | 'any' | '',
    amenity: [...new Set(all('amenity'))],
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) ? date : '',
    free: first('free') === '1' ? '1' : '',
    day: first('day'),
  }
}

export type Filters = ReturnType<typeof readFilters>

/**
 * Whether several ages must all fit a Listing or any one is enough. Parents planning an
 * outing need something for every child, while family support may be for one (ADR 0005).
 */
export const defaultMatch = (path: BrowsePath): 'all' | 'any' =>
  path === '/resources' ? 'any' : 'all'

type Season = DirectoryListing['season']

/** Whether a `YYYY-MM-DD` date falls in an annual season. Null is year-round. */
export function inSeason(season: Season, date: string) {
  if (!season) return true
  const day = (month: number, date: number) => month * 100 + date
  const [, month, date_] = date.split('-').map(Number)
  const today = day(month, date_)
  const start = day(season.startMonth, season.startDay)
  const end = day(season.endMonth, season.endDay)
  // A season that spans New Year ends before it starts.
  return start <= end ? today >= start && today <= end : today >= start || today <= end
}

/** Whether a Listing is open or on, as far as seasons and Event dates tell, on a date. */
function onDate(listing: Listing, date: string) {
  if ('startsAt' in listing)
    return dateInLasVegas(listing.startsAt) <= date && dateInLasVegas(listing.endsAt) >= date
  return inSeason(listing.season, date)
}

type Listing = DirectoryListing | EventSummary

export function inCategory(listing: Listing, slug: string) {
  return listing.categories.some((c) => c.slug === slug || c.parent === slug)
}

export function matches(listing: Listing, filters: Filters, path: BrowsePath = '/search') {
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

/** What sets each Directory apart: its `Browse` message keys and its Category band. */
export const directories = {
  '/things-to-do': {
    membership: 'outings',
    title: 'thingsToDo',
    filteredTitle: 'things',
    count: 'thingsToDoCount',
    all: 'allThingsToDo',
    search: 'searchThingsToDo',
    band: 'bg-sky',
    mascot: { src: '/art/tortoise.svg', height: 68 },
  },
  '/resources': {
    membership: 'family',
    title: 'familyResources',
    filteredTitle: 'familyResources',
    count: 'count',
    all: 'allResources',
    search: 'searchResources',
    band: 'bg-tile-green',
    mascot: { src: '/art/sun.svg', height: 94 },
  },
} as const

export type Directory = keyof typeof directories
export const directoryPaths = Object.keys(directories) as Directory[]
export const isDirectory = (path: BrowsePath): path is Directory =>
  typeof path === 'string' && path in directories
export const categoryTabs = ['places', 'services', 'events'] as const
export type CategoryTab = (typeof categoryTabs)[number]
type CategoryPath = { slug: string; tab?: CategoryTab }
/** An Area page, by the Area's slug. */
type AreaPath = { area: string }
export type BrowsePath = CategoryPath | AreaPath | Directory | '/' | '/events' | '/search'
export function isCategoryPath(path: BrowsePath): path is CategoryPath {
  return typeof path === 'object' && 'slug' in path
}
export function isAreaPath(path: BrowsePath): path is AreaPath {
  return typeof path === 'object' && 'area' in path
}

/**
 * A link to a filtered view. It leaves out `match` when it changes nothing, so the default
 * and the form's always-checked radio share one URL.
 */
export function browseLink(pathname: BrowsePath, filters: Partial<Filters>, page = 1) {
  const { match, age, ...other } = filters
  const rest = { ...other, age: age?.map(({ key }) => key) }
  const matters = match && match !== defaultMatch(pathname) && (filters.age?.length ?? 0) > 1
  const query = Object.fromEntries(
    Object.entries(matters ? { ...rest, match } : rest).filter(([, value]) => value?.length),
  )
  if (isCategoryPath(pathname)) {
    const { slug, tab } = pathname
    return {
      pathname: '/categories/[slug]' as const,
      params: { slug },
      query: { ...query, ...(tab && { tab }), ...(page > 1 && { page: String(page) }) },
      hash: 'results',
    }
  }
  if (isAreaPath(pathname)) {
    return {
      pathname: '/areas/[slug]' as const,
      params: { slug: pathname.area },
      query: { ...query, ...(page > 1 && { page: String(page) }) },
      hash: 'results',
    }
  }
  return {
    pathname,
    query: page > 1 ? { ...query, page: String(page) } : query,
    hash: pathname === '/' || pathname === '/events' ? 'events' : 'results',
  }
}

export function inDirectory(value: string | null | undefined, path: Directory) {
  return value === 'both' || value === directories[path].membership
}

/** One page of results, with the page number kept in range. */
export function paginate<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(pages, Math.max(1, Math.floor(page) || 1))
  return { items: items.slice((current - 1) * size, current * size), page: current, pages }
}
