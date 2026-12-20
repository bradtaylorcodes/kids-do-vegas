import type { EventSummary, ResourceSummary } from '@/data/browse'

export const ages = [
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
    age: ages.filter(({ key }) => [query.age].flat().includes(key)).map(({ key }) => key),
    free: first('free') === '1' ? '1' : '',
    day: first('day'),
  }
}

export type Filters = ReturnType<typeof readFilters>

export function matches(listing: ResourceSummary | EventSummary, filters: Filters) {
  const { area, free, age } = filters
  if (free && !listing.free) return false
  if (area && listing.locations.length && !listing.locations.some((l) => l.areaSlug === area))
    return false
  const { min, max } = listing.ageRange
  return (
    !age.length ||
    ages.some((group) => age.includes(group.key) && min <= group.max && max >= group.min)
  )
}

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function matchesResource(resource: ResourceSummary, filters: Filters) {
  if (filters.category && filters.category !== resource.category?.slug) return false
  const text = [
    resource.title,
    resource.description,
    resource.category?.name,
    resource.organization,
    ...resource.locations.map((l) => l.name),
  ].join(' ')
  return matches(resource, filters) && normalize(text).includes(normalize(filters.q))
}

export function browseLink(pathname: '/' | '/resources', filters: Partial<Filters>, page = 1) {
  const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value?.length))
  return {
    pathname,
    query: page > 1 ? { ...query, page: String(page) } : query,
    hash: pathname === '/' ? 'events' : 'results',
  }
}
