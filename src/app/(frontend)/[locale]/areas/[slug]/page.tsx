import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cache } from 'react'

import { BrowseControls } from '@/components/BrowseControls'
import { EventCard } from '@/components/EventCard'
import { ListingGrid } from '@/components/ListingGrid'
import { browseLink, readFilters, type Query } from '@/components/browseFilters'
import { getAreas } from '@/data/browse'
import { searchArea } from '@/data/directory'
import { localeAlternates } from '@/i18n/metadata'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

type Props = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<Query> }

/** The Area outside the valley, which reads as trips rather than a neighborhood. */
const dayTrips = 'day-trips'

// Metadata and the page share one result, keyed by value.
const areaPage = cache(async (locale: Locale, slug: string, queryJson: string) => {
  const area = (await getAreas()).find((a) => a.slug === slug)
  if (!area) notFound()
  const { age, match, free, page }: Query = JSON.parse(queryJson)
  const filters = readFilters({ age, match, free })
  const [t, results] = await Promise.all([
    getTranslations({ locale, namespace: 'AreaPage' }),
    searchArea(locale, slug, filters, Number(page)),
  ])
  const { name } = area
  const copy =
    slug === dayTrips
      ? { title: t('dayTripsTitle'), intro: t('dayTripsIntro') }
      : { title: t('title', { name }), intro: t('intro', { name }) }
  return { name, ...copy, filters, t, ...results }
})

export async function generateMetadata({ params, searchParams }: Props) {
  const { locale, slug } = await params
  const { title, intro, filters, page, t } = await areaPage(
    locale,
    slug,
    JSON.stringify(await searchParams),
  )
  const { query } = browseLink({ area: slug }, page > 1 ? filters : {}, page)
  return {
    title: page > 1 ? t('page', { title, page }) : title,
    description: intro,
    alternates: localeAlternates(locale, { pathname: '/areas/[slug]', params: { slug }, query }),
  }
}

export default async function AreaPage({ params, searchParams }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const { name, intro, filters, t, items, page, pages, hasListings, valleyWide, events } =
    await areaPage(locale, slug, JSON.stringify(await searchParams))
  const path = { area: slug }
  return (
    <>
      <div className="bg-tile-green">
        <div className="wrap-site grid items-center gap-6 py-8 sm:grid-cols-2 sm:py-10">
          <div className="min-w-0 wrap-anywhere">
            <Link className="mb-3 inline-block" href="/areas">
              ← {t('allAreas')}
            </Link>
            <h1>{name}</h1>
            <p className="mt-3 text-lead">{intro}</p>
          </div>
          {/* Crops the art's cream edges, which only blend into the page background. */}
          <div className="relative aspect-[2.65] overflow-hidden rounded-panel border-2 border-ink">
            <Image
              src="/art/area-skyline.webp"
              loading="eager"
              width={2172}
              height={724}
              sizes="(min-width: 641px) 75vw, 150vw"
              alt=""
              className="absolute top-[-16%] left-1/2 h-[136%] w-auto max-w-none -translate-x-1/2"
            />
          </div>
        </div>
      </div>
      <div className="wrap-site space-y-10 py-7">
        <BrowseControls path={path} filters={filters} />
        <section id="results" className="scroll-mt-4">
          <h2>{t('listings')}</h2>
          {hasListings ? (
            <ListingGrid path={path} listings={items} filters={filters} page={page} pages={pages} />
          ) : (
            <p className="mt-3">{t('empty')}</p>
          )}
        </section>
        {valleyWide.length > 0 && (
          <section>
            <h2>{t('valleyWide')}</h2>
            <ListingGrid path={path} listings={valleyWide} filters={filters} />
          </section>
        )}
        {events.length > 0 && (
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>{t('events')}</h2>
              <Link href={browseLink('/events', { ...filters, area: slug })}>
                {t('allEvents')} →
              </Link>
            </div>
            <ul className="mt-5 grid gap-4 md:grid-cols-2">
              {events.map(({ ageMonths, locations, ...event }) => (
                <li key={event.slug}>
                  <EventCard
                    event={{ ...event, ageRange: ageMonths, location: locations[0]?.name }}
                    locale={locale}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}
