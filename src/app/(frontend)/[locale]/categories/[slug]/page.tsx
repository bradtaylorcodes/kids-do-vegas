import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cache } from 'react'

import { BrowseControls } from '@/components/BrowseControls'
import { JsonLd } from '@/components/JsonLd'
import { ListingGrid } from '@/components/ListingGrid'
import {
  browseLink,
  directories,
  paginate,
  readFilters,
  type Query,
} from '@/components/browseFilters'
import { categoryArt } from '@/components/categoryLook'
import { getAreas, getCategories, getCategoryDescription } from '@/data/browse'
import { directoryPageSize, searchCategory } from '@/data/directory'
import { localeAlternates } from '@/i18n/metadata'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { breadcrumbList, categoryCrumbs, directoryOfCategory } from '@/structuredData'

type Props = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<Query> }

const categoryPage = cache(async (locale: Locale, slug: string, queryJson: string) => {
  const categories = await getCategories(locale)
  const category = categories.find((c) => c.slug === slug)
  if (!category) notFound()
  const query: Query = JSON.parse(queryJson)
  const [t, intro, results] = await Promise.all([
    getTranslations({ locale, namespace: 'CategoryPage' }),
    getCategoryDescription(locale, slug),
    searchCategory(locale, slug, readFilters({ ...query, category: undefined, day: undefined })),
  ])
  const selected = results.groups.find((g) => g.tab === query.tab)
  const listingPage = selected && paginate(selected.listings, Number(query.page), directoryPageSize)
  const description = intro || t('intro', { name: category.name })
  const path = { slug, tab: selected?.tab }
  return { category, categories, description, selected, listingPage, path, t, ...results }
})

export async function generateMetadata({ params, searchParams }: Props) {
  const { locale, slug } = await params
  const { category, description, listingPage, path, t, filters } = await categoryPage(
    locale,
    slug,
    JSON.stringify(await searchParams),
  )
  const page = listingPage?.page ?? 1
  const browse = await getTranslations({ locale, namespace: 'Browse' })
  const title = path.tab ? t('tabTitle', { name: category.name, tab: t(path.tab) }) : category.name
  const { query } = browseLink(path, page > 1 ? filters : {}, page)
  const fullTitle = page > 1 ? browse('page', { title, page }) : title
  return {
    title: fullTitle,
    // Tabs and later pages have their own URLs, so tell their descriptions apart.
    description: fullTitle === category.name ? description : `${fullTitle}. ${description}`,
    alternates: localeAlternates(locale, {
      pathname: '/categories/[slug]',
      params: { slug },
      query,
    }),
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const [
    {
      category,
      categories,
      description,
      selected,
      listingPage,
      path,
      t,
      filters,
      amenities,
      groups,
      total,
    },
    areas,
  ] = await Promise.all([
    categoryPage(locale, slug, JSON.stringify(await searchParams)),
    getAreas(),
  ])
  const parent = categories.find((c) => c.slug === category.parent)
  const children = categories.filter((c) => c.parent === slug)
  const { icon, color } = categoryArt(slug)
  const directory = directoryOfCategory(category.directories)
  const [site, browse] = await Promise.all([getTranslations('Site'), getTranslations('Browse')])
  const breadcrumbs = breadcrumbList(locale, [
    { name: site('name'), href: '/' },
    ...(directory ? [{ name: browse(directories[directory].filteredTitle), href: directory }] : []),
    ...categoryCrumbs(category, parent),
  ])
  const tabs = [
    { tab: undefined, count: total },
    ...groups.map((g) => ({ tab: g.tab, count: g.listings.length })),
  ]
  return (
    <>
      <JsonLd data={[breadcrumbs]} />
      <div className={color}>
        <div className="wrap-site flex items-center justify-between gap-4 py-8 sm:py-12">
          <div className="min-w-0 max-w-2xl wrap-anywhere">
            {parent && (
              <Link
                className="mb-3 inline-block"
                href={{ pathname: '/categories/[slug]', params: { slug: parent.slug } }}
              >
                ← {parent.name}
              </Link>
            )}
            <h1>{category.name}</h1>
            <p className="mt-3 text-lead">{description}</p>
          </div>
          <Image
            src={'/art/' + icon + '.svg'}
            loading="eager"
            width={180}
            height={180}
            alt=""
            className="h-auto w-1/4 max-w-45 shrink-0"
          />
        </div>
      </div>
      <div className="wrap-site space-y-6 py-7">
        {children.length > 0 && (
          <nav aria-label={t('children')} className="flex flex-wrap gap-2">
            {children.map((child) => (
              <Link
                key={child.slug}
                className="chip bg-gold"
                href={{ pathname: '/categories/[slug]', params: { slug: child.slug } }}
              >
                {child.name}
              </Link>
            ))}
          </nav>
        )}
        <BrowseControls path={path} filters={filters} areas={areas} amenities={amenities} />
        <div id="results" className="scroll-mt-4 space-y-8">
          {groups.length > 0 && (
            <nav className="flex flex-wrap border-b-2 border-line" aria-label={t('types')}>
              {tabs.map(({ tab, count }) => (
                <Link
                  key={tab ?? 'all'}
                  href={browseLink({ slug, tab }, filters)}
                  aria-current={path.tab === tab ? 'page' : undefined}
                  className="flex grow items-center justify-center gap-1 border-b-4 border-transparent px-1 py-3 font-display text-sm font-semibold no-underline hover:underline aria-[current=page]:border-ink sm:gap-2 sm:text-xl"
                >
                  {t(tab ?? 'all')}{' '}
                  <span className="rounded-tag bg-gold px-2 text-sm">{count}</span>
                </Link>
              ))}
            </nav>
          )}
          {selected && listingPage ? (
            <section>
              <h2>{t(selected.tab)}</h2>
              <ListingGrid
                listings={listingPage.items}
                path={path}
                filters={filters}
                page={listingPage.page}
                pages={listingPage.pages}
              />
            </section>
          ) : (
            groups
              .filter((g) => g.listings.length)
              .map(({ tab, preview, listings }) => (
                <section key={tab}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2>
                      {t(tab === 'events' ? 'upcoming' : tab)} · {listings.length}
                    </h2>
                    {listings.length > preview.length && (
                      <Link href={browseLink({ slug, tab }, filters)}>{t(`more.${tab}`)} →</Link>
                    )}
                  </div>
                  <ListingGrid preview path={path} filters={filters} listings={preview} />
                </section>
              ))
          )}
          {!total &&
            !selected &&
            (groups.length ? (
              <ListingGrid path={path} filters={filters} listings={[]} />
            ) : (
              <p>{t('empty')}</p>
            ))}
        </div>
      </div>
    </>
  )
}
