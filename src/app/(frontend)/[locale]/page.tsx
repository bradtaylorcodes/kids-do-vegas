import Image from 'next/image'
import type { Metadata } from 'next'
import type { Locale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { AreaLinks, CategoryBand } from '@/components/BrowseSections'
import { UpcomingEvents } from '@/components/UpcomingEvents'
import { ageGroups, browseLink, type Query } from '@/components/browseFilters'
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
      <div className="relative isolate flex min-h-[78svh] flex-col justify-center bg-turquoise pt-5 text-center md:min-h-[68svh] md:pt-[4svh] md:pb-[max(9rem,19svh)]">
        <div className="wrap-site my-auto space-y-3 max-w-[720px] md:max-w-[min(68%,720px)]">
          <p className="text-label font-heavy">{t('eyebrow')}</p>
          <h1 className="max-xs:text-[32px] md:max-xl:text-[clamp(32px,4vw,40px)]">
            {t('heading')}
          </h1>
          <p className="mx-auto max-w-[40ch] text-lead">{t('tagline')}</p>
          <form
            role="search"
            method="get"
            action={getPathname({ locale, href: '/things-to-do' }) + '#results'}
            className="grid grid-cols-2 items-center gap-2 rounded-card border-2 border-ink bg-white p-2 shadow-search xl:grid-cols-[1fr_1fr_auto_auto]"
          >
            <input
              type="search"
              name="q"
              placeholder={browse('searchThingsToDo')}
              aria-label={browse('searchThingsToDo')}
              className="col-span-full h-11 min-w-0 border-b border-line px-3 text-base"
            />
            <select
              name="age"
              aria-label={browse('age')}
              className="filter-field mt-0 pl-2 pr-1 max-xs:col-span-full"
            >
              <option value="">{t('anyAge')}</option>
              {ageGroups.map(({ key }) => (
                <option key={key} value={key}>
                  {browse(key)}
                </option>
              ))}
            </select>
            <select
              name="area"
              aria-label={browse('area')}
              className="filter-field mt-0 pl-2 pr-1 max-xs:col-span-full"
            >
              <option value="">{browse('anyArea')}</option>
              {areas.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
            <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 px-1 text-base font-heavy">
              <input type="checkbox" name="free" value="1" className="size-4 accent-ink" />
              {browse('freeOnly')}
            </label>
            <button className="chip bg-ink px-3 text-paper">{t('find')}</button>
          </form>
          <div className="flex flex-wrap justify-center gap-2">
            {ageGroups.map((age) => (
              <Link
                key={age.key}
                className="chip bg-paper px-3"
                href={browseLink('/things-to-do', { age: [age] })}
              >
                {browse(age.key)}
              </Link>
            ))}
          </div>
        </div>
        <div
          className="relative -z-1 h-[clamp(max(200px,45vw),44svh,96vw)] bg-[url(/art/red-rock.svg)] bg-[length:100%_100%] md:absolute md:inset-x-0 md:bottom-0 md:h-full md:max-h-[48vw]"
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
            className="absolute bottom-[19%] left-[1%] h-auto w-[32%] md:bottom-[16%] md:left-[5%] md:w-[11%]"
          />
          <Image
            src="/art/tortoise.svg"
            alt=""
            width={300}
            height={218}
            className="absolute bottom-[9%] left-[29%] h-auto w-[34%] md:bottom-[11%] md:left-[16%] md:w-[11%]"
          />
          <Image
            src="/art/roadrunner.svg"
            alt=""
            width={279}
            height={200}
            className="absolute right-[1%] bottom-[19%] h-auto w-[41%] -scale-x-100 md:right-[6%] md:bottom-[16%] md:w-[17%]"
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
        <Link className="chip bg-free" href={browseLink('/things-to-do', { free: '1' })}>
          {browse('quickFree')}
        </Link>
        <Link
          className="chip bg-white"
          href={{ pathname: '/categories/[slug]', params: { slug: 'parks-playgrounds' } }}
        >
          {browse('quickParks')}
        </Link>
        <Link
          className="chip bg-white"
          href={{ pathname: '/categories/[slug]', params: { slug: 'libraries' } }}
        >
          {browse('quickLibraries')}
        </Link>
      </div>
      <UpcomingEvents query={query} areas={areas} />
      <CategoryBand path="/things-to-do" categories={categories} />
      <p className="wrap-site pt-4 text-center font-heavy">{t('trust')}</p>
      <AreaLinks areas={areas} allLabel={t('allAreas')} />
      <CategoryBand path="/resources" categories={categories} />
    </>
  )
}
