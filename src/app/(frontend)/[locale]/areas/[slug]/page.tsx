import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cache } from 'react'

import { BrowseControls } from '@/components/BrowseControls'
import { JsonLd } from '@/components/JsonLd'
import { ListingGrid } from '@/components/ListingGrid'
import { browseLink, readFilters, type Query } from '@/components/browseFilters'
import { getAreas } from '@/data/browse'
import { searchArea } from '@/data/directory'
import { localeAlternates } from '@/i18n/metadata'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { breadcrumbList } from '@/structuredData'

type Props = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<Query> }

const areaPage = cache(async (locale: Locale, slug: string, queryJson: string) => {
  const area = (await getAreas()).find((a) => a.slug === slug)
  if (!area) notFound()
  const { age, match, free, page }: Query = JSON.parse(queryJson)
  const filters = readFilters({ age, match, free })
  const [t, results] = await Promise.all([
    getTranslations({ locale, namespace: 'AreasPage' }),
    searchArea(locale, slug, filters, Number(page)),
  ])
  const description = slug === 'day-trips' ? t('trips') : t('intro', { name: area.name })
  return { area, t, description, filters, path: { areaSlug: slug }, ...results }
})

export async function generateMetadata({ params, searchParams }: Props) {
  const { locale, slug } = await params
  const { area, description, filters, path, local } = await areaPage(
    locale,
    slug,
    JSON.stringify(await searchParams),
  )
  const { query } = browseLink(path, local.page > 1 ? filters : {}, local.page)
  const t = await getTranslations({ locale, namespace: 'Browse' })
  const title = local.page > 1 ? t('page', { title: area.name, page: local.page }) : area.name
  return {
    title,
    description: local.page > 1 ? `${title}. ${description}` : description,
    alternates: localeAlternates(locale, { pathname: '/areas/[slug]', params: { slug }, query }),
  }
}

export default async function AreaPage({ params, searchParams }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const { area, t, description, filters, path, local, events, valley } = await areaPage(
    locale,
    slug,
    JSON.stringify(await searchParams),
  )
  const browse = await getTranslations('Browse')
  const site = await getTranslations('Site')
  const breadcrumbs = breadcrumbList(locale, [
    { name: site('name'), href: '/' },
    { name: t('title'), href: '/areas' },
    { name: area.name, href: { pathname: '/areas/[slug]', params: { slug } } },
  ])
  const grid = { path, filters }
  const filtered = filters.age.length > 0 || !!filters.free
  return (
    <>
      <JsonLd data={[breadcrumbs]} />
      <div className="bg-sky/20">
        <div className="wrap-site grid items-center gap-3 py-5 sm:grid-cols-2">
          <div className="min-w-0 space-y-3 wrap-anywhere sm:py-3">
            <Link className="inline-block" href="/areas">
              ← {t('title')}
            </Link>
            <h1>{area.name}</h1>
            <p className="text-lead">{description}</p>
          </div>
          <Image
            src="/art/area-skyline.webp"
            width={2172}
            height={724}
            sizes="(min-width: 640px) 50vw, 100vw"
            loading="eager"
            className="h-auto w-full self-center mix-blend-multiply [clip-path:ellipse(50%_50%)]"
            alt=""
          />
        </div>
      </div>
      <div className="wrap-site space-y-9 py-7">
        <BrowseControls path={path} filters={filters} />
        <section id="results" className="scroll-mt-4">
          <h2>{t('local')}</h2>
          {local.items.length || filtered ? (
            <ListingGrid
              {...grid}
              preview
              listings={local.items}
              page={local.page}
              pages={local.pages}
            />
          ) : (
            <p className="mt-3">{t('empty')}</p>
          )}
        </section>
        <section className="border-t-2 border-line pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2>{t('special')}</h2>
              {(events.length > 0 || filtered) && <p>{t('window')}</p>}
            </div>
            <Link href="/events">{browse('allEvents')} →</Link>
          </div>
          {events.length || filtered ? (
            <ListingGrid {...grid} preview listings={events} />
          ) : (
            <p className="mt-3">{t('noEvents')}</p>
          )}
        </section>
        {valley.length > 0 && (
          <section className="border-t-2 border-line pt-6">
            <h2>{t('valley')}</h2>
            <ListingGrid {...grid} preview listings={valley} />
          </section>
        )}
      </div>
    </>
  )
}
