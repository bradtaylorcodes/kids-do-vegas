import { detailPaths } from '@/i18n/routing'
import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'

import type { EventSummary, DirectoryListing } from '@/data/browse'
import type { Filters } from '@/data/listingSearch'
import { lasVegasTimeZone } from '@/fields/lasVegasTime'
import { Link } from '@/i18n/navigation'

import { Pin } from './BrowseSections'
import { categoryArt } from './categoryLook'
import { FreeTag } from './FreeTag'
import { listingLang, TranslationNote } from './TranslationNote'
import { browseLink, type BrowsePath } from './browseLinks'

const mascots = [
  { icon: 'tortoise', color: 'bg-tile-green' },
  { icon: 'jackrabbit', color: 'bg-tile-purple' },
  { icon: 'roadrunner', color: 'bg-sky' },
  { icon: 'sun', color: 'bg-tile-orange' },
]

type Listing = DirectoryListing | EventSummary

function CardArt({
  listing,
  locale,
  preview,
}: {
  listing: Listing
  locale: string
  preview: boolean
}) {
  const event = 'startsAt' in listing
  const { icon, color } = event
    ? mascots[listing.id % mascots.length]
    : categoryArt(listing.categories[0]?.slug)
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: lasVegasTimeZone }).format(
      new Date(event ? listing.startsAt : 0),
    )
  return (
    <div
      className={`relative isolate grid place-items-center overflow-hidden sm:aspect-[1.55] sm:rounded-t-card ${preview ? 'max-sm:rounded-l-card' : 'aspect-[1.12] rounded-t-card'} ${color}`}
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

/** One page of Listings, with links to the other pages when there are several. */
export async function ListingGrid({
  listings,
  filters,
  page = 1,
  pages = 1,
  path,
  preview = false,
}: {
  listings: Listing[]
  filters: Filters
  page?: number
  pages?: number
  path: BrowsePath
  preview?: boolean
}) {
  const locale = await getLocale()
  const t = await getTranslations('Browse')
  const details = await getTranslations('ListingPage')
  const time = new Intl.DateTimeFormat(locale, { timeZone: lasVegasTimeZone, timeStyle: 'short' })
  if (!listings.length)
    return (
      <div className="space-y-4 py-8 text-center">
        <Image src="/art/tortoise.svg" width={94} height={68} alt="" className="mx-auto" />
        <p className="text-xl font-heavy">{t('empty')}</p>
        <Link className="chip bg-gold" href={browseLink(path, {})}>
          {t('clear')}
        </Link>
      </div>
    )
  return (
    <>
      <div
        className={`mt-5 grid gap-x-2.5 gap-y-4.5 sm:gap-x-4.5 sm:gap-y-6 ${preview ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'}`}
      >
        {listings.map((listing) => {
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
                className={`block h-full rounded-card no-underline ${preview ? 'max-sm:grid max-sm:grid-cols-[32%_minmax(0,1fr)]' : ''}`}
                href={{
                  pathname: detailPaths[event ? 'event' : listing.kind],
                  params: { slug: listing.slug },
                }}
              >
                <CardArt listing={listing} locale={locale} preview={preview} />
                <div className="p-3 sm:p-4">
                  {!event && (
                    <small className="text-xs font-meta text-muted sm:text-label">
                      {listing.categories[0]?.name}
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
                      {min === 0 && max === 18 ? t('allAges') : t('ageRange', { min, max })}
                    </span>
                    {listing.free ? (
                      <FreeTag />
                    ) : (
                      <span
                        lang={listing.priceNote ? lang : undefined}
                        className="rounded-tag bg-gold px-2 py-1 text-xs sm:text-sm"
                      >
                        {listing.priceNote || t('paid')}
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
              aria-current={page === i + 1 ? 'page' : undefined}
              href={browseLink(path, filters, i + 1)}
            >
              {i + 1}
            </Link>
          ))}
        </nav>
      )}
    </>
  )
}
