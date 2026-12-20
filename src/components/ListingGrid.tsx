import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'

import type { EventSummary, ResourceSummary } from '@/data/browse'
import { lasVegasTimeZone } from '@/fields/lasVegasTime'
import { Link } from '@/i18n/navigation'

import { Pin } from './BrowseSections'
import { categoryArt } from './CategoryTile'
import { FreeTag } from './FreeTag'
import { listingLang, TranslationNote } from './TranslationNote'
import { browseLink, type Filters } from './browseFilters'

const mascots = [
  { icon: 'tortoise', color: 'bg-tile-green' },
  { icon: 'jackrabbit', color: 'bg-tile-purple' },
  { icon: 'roadrunner', color: 'bg-sky' },
  { icon: 'sun', color: 'bg-tile-orange' },
]

type Listing = ResourceSummary | EventSummary

function CardArt({ listing, locale }: { listing: Listing; locale: string }) {
  const event = 'startsAt' in listing
  const { icon, color } = event
    ? mascots[listing.id % mascots.length]
    : categoryArt(listing.category?.slug ?? '')
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: lasVegasTimeZone }).format(
      new Date(event ? listing.startsAt : 0),
    )
  return (
    <div
      className={`relative isolate grid aspect-[1.12] place-items-center overflow-hidden rounded-t-card sm:aspect-[1.55] ${color}`}
    >
      <svg
        viewBox="0 0 300 160"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 -z-1 size-full"
      >
        <circle cx="240" cy="34" r="22" fill="white" opacity=".35" />
        <path d="M0 108Q65 48 162 97T300 80V160H0Z" fill="white" opacity=".27" />
        <path d="M0 107Q90 154 190 110T300 124V160H0Z" fill="white" opacity=".32" />
      </svg>
      <Image
        src={`/art/${icon}.svg`}
        width={140}
        height={120}
        className={`absolute h-[66%] w-[50%] object-contain ${event ? 'left-[34%]' : ''}`}
        alt=""
      />
      {event && (
        <time
          dateTime={listing.startsAt}
          className="absolute top-2 left-2 -rotate-7 rounded-stamp border-3 border-white bg-gold px-2 py-1 text-center text-[11px] leading-[1.12] font-black uppercase sm:text-xs"
        >
          {format({ weekday: 'short' })}
          <b className="block font-display text-xl font-semibold sm:text-2xl">
            {format({ day: 'numeric' })}
          </b>
          {format({ month: 'short' })}
        </time>
      )}
    </div>
  )
}

export async function ListingGrid({
  listings,
  filters,
  page,
  events = false,
}: {
  listings: Listing[]
  filters: Filters
  page: number
  events?: boolean
}) {
  const locale = await getLocale()
  const t = await getTranslations('Browse')
  const details = await getTranslations('ListingPage')
  const time = new Intl.DateTimeFormat(locale, { timeZone: lasVegasTimeZone, timeStyle: 'short' })
  const pages = Math.ceil(listings.length / 8)
  const current = Math.min(pages, Math.max(1, Math.floor(page) || 1))
  if (!listings.length)
    return (
      <div className="space-y-4 py-8 text-center">
        <Image src="/art/tortoise.svg" width={94} height={68} alt="" className="mx-auto" />
        <p className="text-xl font-heavy">{t('empty')}</p>
        <Link
          className="chip bg-gold"
          href={browseLink(events ? '/' : '/resources', events ? { day: 'week' } : {})}
        >
          {events ? t('week') : t('allResources')}
        </Link>
      </div>
    )
  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-x-2.5 gap-y-4.5 sm:gap-x-4.5 sm:gap-y-6 md:grid-cols-3 lg:grid-cols-4">
        {listings.slice((current - 1) * 8, current * 8).map((listing) => {
          const event = 'startsAt' in listing
          const {
            locations,
            ageRange: { min, max },
          } = listing
          const lang = listingLang(locale, listing.translationStatus)
          const place =
            locations.length > 1
              ? t('locations', { count: locations.length })
              : (locations[0]?.area ?? locations[0]?.name ?? details('valleyWide'))
          return (
            <article
              key={listing.slug}
              className="listing-card motion-safe:transition-transform motion-safe:hover:-translate-y-1"
            >
              <Link
                className="block h-full rounded-card no-underline"
                href={{
                  pathname: event ? '/events/[slug]' : '/resources/[slug]',
                  params: { slug: listing.slug },
                }}
              >
                <CardArt listing={listing} locale={locale} />
                <div className="p-3 sm:p-4">
                  {!event && (
                    <small className="text-xs font-meta text-muted sm:text-label">
                      {listing.category?.name}
                    </small>
                  )}
                  <h3 lang={lang} className="mt-1 mb-2 max-sm:text-lg">
                    {listing.title}
                  </h3>
                  <div className="flex items-center gap-1 text-xs font-meta text-muted sm:text-label">
                    {!event && <Pin />}
                    <span>
                      {event &&
                        time.formatRange(new Date(listing.startsAt), new Date(listing.endsAt)) +
                          ' · '}
                      {event ? (locations[0]?.name ?? place) : place}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-start gap-1.5">
                    <span className="rounded-tag bg-age px-2 py-1 text-xs sm:text-sm">
                      {min === 0 && max === 18 ? t('allAges') : t('ages', { min, max })}
                    </span>
                    {listing.free ? (
                      <FreeTag />
                    ) : (
                      <span
                        lang={listing.price ? lang : undefined}
                        className="rounded-tag bg-gold px-2 py-1 text-xs sm:text-sm"
                      >
                        {listing.price || t('paid')}
                      </span>
                    )}
                    <TranslationNote locale={locale} status={listing.translationStatus} />
                  </div>
                </div>
              </Link>
            </article>
          )
        })}
      </div>
      {pages > 1 && (
        <nav aria-label={t('pages')} className="mt-8 flex flex-wrap justify-center gap-3">
          {Array.from({ length: pages }, (_, i) => (
            <Link
              key={i}
              className="chip w-12 bg-white aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              aria-current={current === i + 1 ? 'page' : undefined}
              href={browseLink(events ? '/' : '/resources', filters, i + 1)}
            >
              {i + 1}
            </Link>
          ))}
        </nav>
      )}
    </>
  )
}
