import type { Locale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { BrowseControls } from '@/components/BrowseControls'
import { AreaLinks, CategoryBand } from '@/components/BrowseSections'
import { ListingGrid } from '@/components/ListingGrid'
import { matchesResource, readFilters, type Query } from '@/components/browseFilters'
import { getAreas, getCategories, getResourceDirectory } from '@/data/browse'
import { localeAlternates } from '@/i18n/metadata'

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<Query> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'ResourcesPage' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localeAlternates(locale, '/resources'),
  }
}

export default async function ResourcesPage({ params, searchParams }: Props) {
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
  const listings = resources.filter((resource) => matchesResource(resource, filters))
  return (
    <>
      <CategoryBand categories={categories} filters={filters} />
      <section id="results" className="wrap-site scroll-mt-4 py-5">
        <BrowseControls categories={categories} areas={areas} filters={filters} />
        <h2 className="mt-8">{t('count', { count: listings.length })}</h2>
        <ListingGrid listings={listings} filters={filters} page={Number(query.page)} />
      </section>
      <AreaLinks areas={areas} />
    </>
  )
}
