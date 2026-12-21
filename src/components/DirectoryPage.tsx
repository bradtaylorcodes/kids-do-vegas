import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'

import { getAreas, getCategories, getDirectoryListings } from '@/data/browse'
import { getPathname } from '@/i18n/navigation'
import { BrowseControls } from './BrowseControls'
import { AreaLinks, CategoryBand } from './BrowseSections'
import { ListingGrid } from './ListingGrid'
import {
  browseLink,
  inDirectory,
  directories,
  directoryPaths,
  matches,
  readFilters,
  type Directory,
} from './browseFilters'
import type { SectionProps } from './sectionMetadata'

export function directoryPage(path: Directory) {
  return async function DirectoryPage({ params, searchParams }: SectionProps) {
    const { locale } = await params
    setRequestLocale(locale)
    const query = await searchParams
    const filters = readFilters(query)
    const [areas, categories, directoryListings, t] = await Promise.all([
      getAreas(),
      getCategories(locale),
      getDirectoryListings(locale),
      getTranslations('Browse'),
    ])
    const category = categories.find((c) => c.slug === filters.category)
    const target =
      category && directoryPaths.find((candidate) => inDirectory(category.directories, candidate))
    if (category && target && !inDirectory(category.directories, path)) {
      // getPathname drops the hash, so add it back to land on the results.
      redirect(
        getPathname({
          locale,
          href: browseLink(target, filters),
        }) + '#results',
      )
    }
    const listings = directoryListings.filter(
      (r) => inDirectory(r.directories, path) && matches(r, filters),
    )
    return (
      <>
        <CategoryBand path={path} categories={categories} filters={filters} />
        <section id="results" className="wrap-site scroll-mt-4 py-5">
          <BrowseControls
            path={path}
            categories={categories.filter((c) => inDirectory(c.directories, path))}
            areas={areas}
            filters={filters}
          />
          <h2 className="mt-8">{t(directories[path].count, { count: listings.length })}</h2>
          <ListingGrid
            path={path}
            listings={listings}
            filters={filters}
            page={Number(query.page)}
          />
        </section>
        <AreaLinks areas={areas} />
      </>
    )
  }
}
