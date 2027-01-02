import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getListingDetail, type DetailKind, type ListingDetail } from '@/data/details'
import { inDirectory, type Directory } from '@/data/directories'
import { getEventsAtLocations } from '@/data/events'
import { locationLabel } from '@/data/relations'
import { lasVegasTimeZone } from '@/fields/lasVegasTime'
import { absoluteUrl, localeAlternates } from '@/i18n/metadata'
import { Link } from '@/i18n/navigation'
import { detailPaths, type Locale } from '@/i18n/routing'
import { breadcrumbList, categoryCrumbs, listingData } from '@/structuredData'
import { categoryArt } from './categoryLook'
import { EventCard } from './EventCard'
import { FreeTag } from './FreeTag'
import { JsonLd } from './JsonLd'
import { RecommendedAges } from './RecommendedAges'
import { ReportProblem } from './ReportProblem'
import { listingLang, TranslationNote } from './TranslationNote'

export type DetailProps = { params: Promise<{ locale: Locale; slug: string }> }

export function detailMetadata(kind: DetailKind) {
  return async ({ params }: DetailProps) => {
    const { locale, slug } = await params
    const listing = await getListingDetail(kind, slug, locale)
    if (!listing) notFound()
    const t = await getTranslations({ locale, namespace: 'ListingPage' })
    return {
      title: listing.title,
      description: listing.description?.trim() || t('summary', { title: listing.title }),
      alternates: localeAlternates(locale, { pathname: detailPaths[kind], params: { slug } }),
    }
  }
}

function seasonDates(season: ListingDetail['season'], locale: Locale) {
  const { startMonth, startDay, endMonth, endDay } = season ?? {}
  if (!startMonth || !startDay || !endMonth || !endDay) return null
  // Format each date independently: seasons can cross New Year and include February 29.
  const date = (month: number, day: number) =>
    new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
      Date.UTC(2000, month - 1, day),
    )
  return date(startMonth, startDay) + ' – ' + date(endMonth, endDay)
}

async function VisitFacts({ listing, locale }: { listing: ListingDetail; locale: Locale }) {
  const t = await getTranslations('ListingPage')
  const lang = listingLang(locale, listing.translationStatus)
  return (
    <section>
      <h2>{t('visit')}</h2>
      <dl className="[&>div]:grid [&>div]:gap-1 [&>div]:border-b [&>div]:border-line [&>div]:py-3 sm:[&>div]:grid-cols-[minmax(120px,32%)_1fr]">
        {listing.hours && (
          <div>
            <dt>{t('hours')}</dt>
            <dd lang={lang}>{listing.hours}</dd>
          </div>
        )}
        {listing.priceNote && (
          <div>
            <dt>{t('price')}</dt>
            <dd lang={lang}>{listing.priceNote}</dd>
          </div>
        )}
        <div>
          <dt>{t('season')}</dt>
          <dd>{seasonDates(listing.season, locale) ?? t('yearRound')}</dd>
        </div>
        {listing.amenities.length > 0 && (
          <div>
            <dt>{t('amenities')}</dt>
            <dd>
              <ul className="space-y-2">
                {listing.amenities.map(({ id, name, season }) => {
                  const dates = seasonDates(season, locale)
                  return (
                    <li key={id}>
                      {name}
                      {dates && <strong className="block text-brown">{dates}</strong>}
                    </li>
                  )
                })}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}

const button =
  'inline-flex min-h-11 items-center justify-center rounded-pill border-2 border-ink bg-gold px-5 py-2 shadow-press no-underline hover:bg-tile-orange'
const panel = 'space-y-5 rounded-panel border-2 border-ink p-5 shadow-card sm:p-7'

export async function DetailPage({ params, kind }: DetailProps & { kind: DetailKind }) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const listing = await getListingDetail(kind, slug, locale)
  if (!listing) notFound()
  const {
    locations,
    categories,
    translationStatus,
    organization,
    lastVerified,
    checked,
    website,
    phone,
  } = listing
  const [events, t, browse, site] = await Promise.all([
    getEventsAtLocations(
      locations.map((l) => l.id),
      locale,
    ),
    getTranslations('ListingPage'),
    getTranslations('Browse'),
    getTranslations('Site'),
  ])
  const day = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: lasVegasTimeZone }).format(
      new Date(date),
    )
  const place = kind === 'place'
  const lang = listingLang(locale, translationStatus)
  const { icon, color } = categoryArt(categories[0]?.slug)
  const directory: Directory =
    listing.directories === 'family' || (!place && listing.directories === 'both')
      ? '/resources'
      : '/things-to-do'
  const directoryName = browse(directory === '/resources' ? 'familyResources' : 'things')
  const page = { pathname: detailPaths[kind], params: { slug } }
  // An overridden Listing may have no Category in its Directory.
  const category = categories.find((c) => inDirectory(c.directories, directory))
  const structuredData = [
    ...listingData(listing, { url: absoluteUrl(locale, page), valley: t('valley') }),
    breadcrumbList(locale, [
      { name: site('name'), href: '/' },
      { name: directoryName, href: directory },
      ...(category ? categoryCrumbs(category, category.parent) : []),
      { name: listing.title, href: page },
    ]),
  ]
  const art = (
    <Image src={'/art/' + icon + '.svg'} alt="" width={180} height={180} className="w-full" />
  )
  const title = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-4 text-label">
        {categories.map((c) => (
          <Link key={c.slug} href={{ pathname: '/categories/[slug]', params: { slug: c.slug } }}>
            {c.name}
          </Link>
        ))}
      </div>
      <h1 lang={lang}>{listing.title}</h1>
      <TranslationNote locale={locale} status={translationStatus} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-pill bg-age px-3 py-1 text-sm font-heavy">
          <RecommendedAges range={listing.ageRange} />
        </span>
        {listing.free && <FreeTag />}
        <strong className="text-label">
          {locations.length > 1
            ? browse('locations', { count: locations.length })
            : locations.length
              ? locations[0].area
              : t('valleyWide')}
        </strong>
      </div>
    </div>
  )
  const intro = listing.description && (
    <p className="max-w-[59ch] text-lead" lang={lang}>
      {listing.description}
    </p>
  )
  const contact = (phone || website) && (
    <div className="flex flex-wrap items-center gap-4">
      {phone && (
        <a className={place ? '' : button} href={'tel:' + phone.replace(/[^+0-9]/g, '')}>
          {t('call', { phone })}
        </a>
      )}
      {website && (
        <a className={button} href={website}>
          {t('website')} ↗
        </a>
      )}
    </div>
  )
  const sites = locations.map((location) => (
    <div key={location.id} className="space-y-2">
      <h2 className="text-h3">{locationLabel(location)}</h2>
      <p>{location.address}</p>
      {location.directions && (
        <a className={place ? button : 'inline-block py-1'} href={location.directions}>
          {t('directions')}
          <span className="sr-only"> · {location.name}</span> ↗
        </a>
      )}
    </div>
  ))
  const upcoming = events.length > 0 && (
    <section className="space-y-4">
      <h2>{browse('relatedEvents')}</h2>
      <ul className="grid gap-4">
        {events.map((event) => (
          <li key={event.slug}>
            <EventCard event={event} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <article className="wrap-site space-y-7 py-7 [overflow-wrap:anywhere]">
      <JsonLd data={structuredData} />
      <Link className="inline-block text-label" href={directory}>
        ← {directoryName}
      </Link>
      {place ? (
        <>
          <div
            className={
              'flex flex-col-reverse justify-between gap-4 rounded-panel border-2 border-ink p-6 sm:flex-row sm:items-center sm:p-10 ' +
              color
            }
          >
            <div className="space-y-5">
              {title}
              {intro}
            </div>
            <div className="w-20 shrink-0 sm:w-1/5">{art}</div>
          </div>
          <div className="grid items-start gap-7 md:grid-cols-[3fr_2fr]">
            <VisitFacts listing={listing} locale={locale} />
            <aside className={panel + ' bg-white md:row-span-2'}>
              {sites}
              {contact}
            </aside>
            {upcoming}
          </div>
        </>
      ) : (
        <div className="grid items-start gap-8 md:grid-cols-[2fr_3fr]">
          <div className={panel + ' md:sticky md:top-5 ' + color}>
            <div className="w-16">{art}</div>
            {title}
            {listing.schedule && <p lang={lang}>{listing.schedule}</p>}
            {contact}
            {sites}
          </div>
          <div className="space-y-7">
            {(intro || listing.priceNote) && (
              <section className="space-y-3">
                <h2>{t('about')}</h2>
                {intro}
                {listing.priceNote && (
                  <p>
                    <strong>{t('price')} </strong>
                    <span lang={lang}>{listing.priceNote}</span>
                  </p>
                )}
              </section>
            )}
            {upcoming}
          </div>
        </div>
      )}
      {(organization || lastVerified || checked) && (
        <footer className="flex flex-wrap justify-between gap-3 border-t border-line pt-5 text-label text-muted">
          {organization && (
            <p>
              {t('offeredBy')}{' '}
              {organization.website ? (
                <a href={organization.website}>{organization.name} ↗</a>
              ) : (
                organization.name
              )}
            </p>
          )}
          {(lastVerified || checked) && (
            <div className="space-y-1">
              {lastVerified && (
                <time className="block" dateTime={lastVerified}>
                  {t('verified', { date: day(lastVerified) })}
                </time>
              )}
              {checked && (
                <time className="block" dateTime={checked.on}>
                  {t(checked.cityData ? 'checkedCityData' : 'checkedWebsite', {
                    date: day(checked.on),
                  })}
                </time>
              )}
            </div>
          )}
        </footer>
      )}
      <ReportProblem listing={listing.id} />
    </article>
  )
}
