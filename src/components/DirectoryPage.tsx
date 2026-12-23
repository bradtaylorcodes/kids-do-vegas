import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import type { Locale } from '@/i18n/routing'
import { getAreas } from '@/data/browse'
import { searchDirectory } from '@/data/directory'
import { getPathname } from '@/i18n/navigation'
import { localeAlternates } from '@/i18n/metadata'
import { BrowseControls } from './BrowseControls'
import { AreaLinks, CategoryBand } from './BrowseSections'
import { ListingGrid } from './ListingGrid'
import {
  browseLink,
  inDirectory,
  directories,
  directoryPaths,
  readFilters,
  type Directory,
  type Query,
} from './browseFilters'
import type { SectionProps } from './sectionMetadata'

const pageNumber = (value: string | string[] | undefined) =>
  Math.max(1, Math.floor(Number([value].flat()[0])) || 1)

// Metadata and the page can receive different objects for the same query.
// Give React a value key so both use the same filtered and sorted results.
const directoryResults = cache((locale: Locale, path: Directory, key: string) => {
  const query: Query = JSON.parse(key)
  return searchDirectory(locale, path, readFilters(query), pageNumber(query.page))
})

/**
 * A view filtered only by Category or only by Area points to that landing page. Other first
 * pages point to the Directory. Later pages keep their own URL, filters included, so their
 * Listings can be found.
 */
export function directoryMetadata(path: Directory) {
  const namespace = path === '/things-to-do' ? 'ThingsToDoPage' : 'ResourcesPage'
  return async function generateMetadata({ params, searchParams }: SectionProps) {
    const { locale } = await params
    const query = await searchParams
    // A page past the end shows the last one.
    const { page, filters, categories } = await directoryResults(
      locale,
      path,
      JSON.stringify(query),
    )
    const [t, areas] = await Promise.all([getTranslations({ locale, namespace }), getAreas()])
    const { query: canonical } = browseLink(path, filters, page)
    const oneFilter = page === 1 && Object.keys(canonical).length === 1
    const categoryOnly =
      oneFilter &&
      categories.some((c) => c.slug === filters.category && inDirectory(c.directories, path))
    const areaOnly = oneFilter && areas.some((a) => a.slug === filters.area)
    return {
      title: page > 1 ? t('titlePage', { page }) : t('title'),
      description: t('description'),
      alternates: localeAlternates(
        locale,
        categoryOnly
          ? { pathname: '/categories/[slug]', params: { slug: filters.category } }
          : areaOnly
            ? { pathname: '/areas/[slug]', params: { slug: filters.area } }
            : page > 1
              ? { pathname: path, query: canonical }
              : path,
      ),
    }
  }
}

export function directoryPage(path: Directory) {
  return async function DirectoryPage({ params, searchParams }: SectionProps) {
    const { locale } = await params
    setRequestLocale(locale)
    const query = await searchParams
    const [areas, results, t] = await Promise.all([
      getAreas(),
      directoryResults(locale, path, JSON.stringify(query)),
      getTranslations('Browse'),
    ])
    const { categories, filters } = results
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
    if (results.removedAmenities) {
      redirect(getPathname({ locale, href: browseLink(path, filters, results.page) }) + '#results')
    }
    return (
      <>
        <CategoryBand path={path} categories={categories} filters={filters} />
        <section id="results" className="wrap-site scroll-mt-4 py-5">
          <BrowseControls
            path={path}
            categories={categories.filter((c) => inDirectory(c.directories, path))}
            amenities={results.amenities}
            areas={areas}
            filters={filters}
          />
          <h2 className="mt-8">{t(directories[path].count, { count: results.total })}</h2>
          <ListingGrid
            path={path}
            listings={results.items}
            filters={filters}
            page={results.page}
            pages={results.pages}
          />
        </section>
        <AreaLinks areas={areas} />
      </>
    )
  }
}
