import type { Locale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'

import { getAreas, getCategories, getResourceDirectory } from '@/data/browse'
import { localeAlternates } from '@/i18n/metadata'
import { getPathname } from '@/i18n/navigation'
import { BrowseControls } from './BrowseControls'
import { AreaLinks, CategoryBand } from './BrowseSections'
import { ListingGrid } from './ListingGrid'
import { browseLink, matches, readFilters, type Directory, type Query } from './browseFilters'
import { directoryFor } from './categoryLook'

export type SectionProps = { params: Promise<{ locale: Locale }>; searchParams: Promise<Query> }

const sections = {
  '/things-to-do': 'ThingsToDoPage',
  '/resources': 'ResourcesPage',
  '/search': 'SearchPage',
  '/events': 'EventsPage',
  '/areas': 'AreasPage',
} as const

export function sectionMetadata(path: keyof typeof sections) {
  return async function generateMetadata({ params }: SectionProps) {
    const { locale } = await params
    const t = await getTranslations({ locale, namespace: sections[path] })
    return {
      title: t('title'),
      description: t('description'),
      alternates: localeAlternates(locale, path),
    }
  }
}

export function directoryPage(path: Directory) {
  return async function DirectoryPage({ params, searchParams }: SectionProps) {
    const { locale } = await params
    setRequestLocale(locale)
    const query = await searchParams
    const filters = readFilters(query)
    const [areas, categories, resources, t] = await Promise.all([
      getAreas(),
      getCategories(locale),
      getResourceDirectory(locale),
      getTranslations('Browse'),
    ])
    const category = categories.find((c) => c.slug === filters.category)
    if (category && directoryFor(category.slug) !== path) {
      redirect(
        getPathname({ locale, href: browseLink(directoryFor(category.slug), filters) }) +
          '#results',
      )
    }
    const listings = resources.filter(
      (r) => directoryFor(r.category?.slug) === path && matches(r, filters),
    )
    return (
      <>
        <CategoryBand path={path} categories={categories} filters={filters} />
        <section id="results" className="wrap-site scroll-mt-4 py-5">
          <BrowseControls
            path={path}
            categories={categories.filter((c) => directoryFor(c.slug) === path)}
            areas={areas}
            filters={filters}
          />
          <h2 className="mt-8">
            {t(path === '/things-to-do' ? 'thingsToDoCount' : 'count', { count: listings.length })}
          </h2>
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
