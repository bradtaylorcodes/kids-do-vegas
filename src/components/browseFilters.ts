import type { EventSummary, DirectoryListing } from '@/data/browse'

export const ageGroups = [
  { key: 'baby', min: 0, max: 1 },
  { key: 'toddler', min: 1, max: 3 },
  { key: 'preschool', min: 3, max: 5 },
  { key: 'elementary', min: 5, max: 10 },
  { key: 'tween', min: 10, max: 13 },
  { key: 'teen', min: 13, max: 18 },
] as const

export type Query = Record<string, string | string[] | undefined>

export function readFilters(query: Query) {
  const first = (key: string) => [query[key]].flat()[0]?.trim() ?? ''
  return {
    q: first('q'),
    category: first('category'),
    area: first('area'),
    age: ageGroups.filter(({ key }) => [query.age].flat().includes(key)).map(({ key }) => key),
    free: first('free') === '1' ? '1' : '',
    day: first('day'),
  }
}

export type Filters = ReturnType<typeof readFilters>

export function matches(listing: DirectoryListing | EventSummary, filters: Filters) {
  const { area, free, age, q } = filters
  if (
    'categories' in listing &&
    filters.category &&
    !listing.categories.some((c) => c.slug === filters.category)
  )
    return false
  if (q) {
    const text = normalize(
      [
        listing.title,
        listing.description,
        listing.organization,
        'categories' in listing ? listing.categories.map((c) => c.name).join(' ') : '',
        ...listing.locations.flatMap((location) => [location.name, location.area]),
      ].join(' '),
    )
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
  const { min, max } = listing.ageRange
  return (
    !age.length ||
    ageGroups.some((group) => age.includes(group.key) && min <= group.max && max >= group.min)
  )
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
export const isDirectory = (path: string): path is Directory => path in directories
export type BrowsePath = Directory | '/' | '/events' | '/search'

export function browseLink(pathname: BrowsePath, filters: Partial<Filters>, page = 1) {
  const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value?.length))
  return {
    pathname,
    query: page > 1 ? { ...query, page: String(page) } : query,
    hash: pathname === '/' || pathname === '/events' ? 'events' : 'results',
  }
}

export function inDirectory(value: string | null | undefined, path: Directory) {
  return value === 'both' || value === directories[path].membership
}
