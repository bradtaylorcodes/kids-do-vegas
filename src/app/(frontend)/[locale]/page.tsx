import Image from 'next/image'
import type { Metadata } from 'next'
import type { Locale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { SearchBox } from '@/components/BrowseControls'
import { AreaLinks, CategoryBand } from '@/components/BrowseSections'
import { UpcomingEvents } from '@/components/UpcomingEvents'
import type { Query } from '@/components/browseFilters'
import { getAreas, getCategories } from '@/data/browse'
import { getPathname, Link } from '@/i18n/navigation'
import { localeAlternates } from '@/i18n/metadata'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params

  return { alternates: localeAlternates(locale as Locale, '/') }
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<Query>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const query = await searchParams
  const [t, areas, categories] = await Promise.all([
    getTranslations('HomePage'),
    getAreas(),
    getCategories(locale),
  ])
  const browse = await getTranslations('Browse')
  return (
    <>
      <div className="relative isolate bg-turquoise pt-5 text-center md:pt-[clamp(26px,3vw,56px)] md:pb-36">
        <div className="wrap-site space-y-3 md:max-w-[min(52%,720px)]">
          <h1 className="max-xs:text-[32px] md:max-xl:text-[clamp(32px,4vw,40px)]">
            {t('heading')}
          </h1>
          <p className="mx-auto max-w-[40ch] text-lead">{t('tagline')}</p>
          <form role="search" action={getPathname({ locale, href: '/search' })}>
            <SearchBox />
          </form>
        </div>
        <div
          className="relative -z-1 h-[clamp(144px,40vw,250px)] bg-[url(/art/red-rock.svg)] bg-[length:100%_100%] md:absolute md:inset-0 md:h-auto"
          aria-hidden="true"
        >
          <svg
            className="absolute -bottom-px left-0 h-[36%] w-full"
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
          >
            <path
              className="fill-sand"
              d="M0 99Q270 29 499 88Q702 138 979 70Q1230 36 1440 80V160H0Z"
            />
            <path
              className="fill-paper"
              d="M0 121Q140 95 396 125T843 117Q1050 86 1248 113Q1383 129 1440 113V160H0Z"
            />
          </svg>
          <Image
            src="/art/jackrabbit.svg"
            alt=""
            width={222}
            height={240}
            className="absolute bottom-[16%] left-[6%] h-auto w-[25%] md:left-[5%] md:w-[11%]"
          />
          <Image
            src="/art/tortoise.svg"
            alt=""
            width={300}
            height={218}
            className="absolute bottom-[11%] left-[32%] h-auto w-[26%] md:left-[16%] md:w-[11%]"
          />
          <Image
            src="/art/roadrunner.svg"
            alt=""
            width={279}
            height={200}
            className="absolute right-[6%] bottom-[16%] h-auto w-[34%] -scale-x-100 md:w-[17%]"
          />
        </div>
      </div>
      <div className="wrap-site my-4 flex flex-wrap justify-center gap-2 sm:gap-3">
        <Link
          className="chip bg-white"
          href={{ pathname: '/events', query: { q: browse('quickStories') } }}
        >
          {browse('quickStories')}
        </Link>
        <Link className="chip bg-free" href={{ pathname: '/search', query: { free: '1' } }}>
          {browse('quickFree')}
        </Link>
        <Link
          className="chip bg-white"
          href={{
            pathname: '/things-to-do',
            query: { category: 'parks-playgrounds' },
            hash: 'results',
          }}
        >
          {browse('quickParks')}
        </Link>
        <Link
          className="chip bg-white"
          href={{ pathname: '/things-to-do', query: { category: 'libraries' }, hash: 'results' }}
        >
          {browse('quickLibraries')}
        </Link>
      </div>
      <UpcomingEvents query={query} areas={areas} />
      <CategoryBand path="/things-to-do" categories={categories} />
      <AreaLinks areas={areas} />
      <CategoryBand path="/resources" categories={categories} />
    </>
  )
}
