import Image from 'next/image'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { browseUrl } from '@/components/browseUrl'
import { SearchBox } from '@/components/BrowseControls'
import { HomeCategories, ThisWeek } from '@/components/HomeSections'
import { getAreas, getCategories } from '@/data/browse'
import { Link } from '@/i18n/navigation'
import { localeAlternates } from '@/i18n/metadata'
import { routing } from '@/i18n/routing'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) return {}
  return { alternates: localeAlternates(locale, '/') }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, areas, categories] = await Promise.all([
    getTranslations('HomePage'),
    getAreas(),
    getCategories(locale),
  ])
  const browse = await getTranslations('Browse')
  return (
    <>
      <div className="relative isolate flex flex-col bg-turquoise pt-8 text-center md:min-h-[min(43vw,700px)] md:pt-[min(6vw,96px)] md:pb-[16vw]">
        <div className="wrap-site space-y-4 md:max-w-[min(56%,760px)]">
          <h1 className="text-[clamp(32px,9.2vw,52px)] md:text-[min(4.65vw,64px)]">
            {t('heading')}
          </h1>
          <p className="mx-auto max-w-[40ch] text-lead">{t('tagline')}</p>
          <form role="search" action={browseUrl(locale, '/things-to-do')}>
            <SearchBox path="/things-to-do" />
          </form>
        </div>
        <div
          className="relative -z-1 mt-2 h-[76vw] min-[560px]:h-[48vw] bg-[url(/art/red-rock.svg)] bg-[length:100%_100%] md:absolute md:inset-x-0 md:bottom-0 md:h-full md:max-h-[48vw]"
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
            className="absolute bottom-[19%] left-[1%] h-auto w-[32%] min-[560px]:left-[2%] min-[560px]:w-[21%] md:bottom-[16%] md:left-[5%] md:w-[11%]"
          />
          <Image
            src="/art/tortoise.svg"
            alt=""
            width={300}
            height={218}
            className="absolute bottom-[9%] left-[29%] h-auto w-[34%] min-[560px]:left-[22%] min-[560px]:w-[24%] md:bottom-[11%] md:left-[16%] md:w-[11%]"
          />
          <Image
            src="/art/roadrunner.svg"
            alt=""
            width={279}
            height={200}
            className="absolute right-[1%] bottom-[19%] h-auto w-[41%] -scale-x-100 min-[560px]:w-[29%] md:right-[6%] md:bottom-[16%] md:w-[17%]"
          />
        </div>
      </div>
      <ThisWeek locale={locale} />
      <HomeCategories path="/things-to-do" categories={categories} />
      <section className="wrap-site py-8 text-center md:py-10">
        <h2 className="mb-5">{browse('explore')}</h2>
        <div className="flex flex-wrap justify-center gap-3">
          {areas.map(({ slug, name }) => (
            <Link
              key={slug}
              className="chip bg-gold"
              href={{ pathname: '/areas/[slug]', params: { slug } }}
            >
              {name}
            </Link>
          ))}
          <Link className="chip bg-gold" href="/areas">
            {t('allAreas')} →
          </Link>
        </div>
      </section>
      <HomeCategories path="/resources" categories={categories} />
    </>
  )
}
