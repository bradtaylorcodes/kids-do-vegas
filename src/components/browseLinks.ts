import type { Directory } from '@/data/directories'
import { defaultMatch, type CategoryTab, type Filters } from '@/data/listingSearch'

type CategoryPath = { slug: string; tab?: CategoryTab }
type AreaPath = { areaSlug: string }
export type BrowsePath = AreaPath | CategoryPath | Directory | '/events'
export function isAreaPath(path: BrowsePath): path is AreaPath {
  return typeof path === 'object' && 'areaSlug' in path
}

export function isCategoryPath(path: BrowsePath): path is CategoryPath {
  return typeof path === 'object' && 'slug' in path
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
  if (isAreaPath(pathname)) {
    return {
      pathname: '/areas/[slug]' as const,
      params: { slug: pathname.areaSlug },
      query: page > 1 ? { ...query, page: String(page) } : query,
      hash: 'results',
    }
  }
  if (isCategoryPath(pathname)) {
    const { slug, tab } = pathname
    return {
      pathname: '/categories/[slug]' as const,
      params: { slug },
      query: { ...query, ...(tab && { tab }), ...(page > 1 && { page: String(page) }) },
      hash: 'results',
    }
  }
  return {
    pathname,
    query: page > 1 ? { ...query, page: String(page) } : query,
    hash: pathname === '/events' ? 'events' : 'results',
  }
}
