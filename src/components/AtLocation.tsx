import { getLocale, getTranslations } from 'next-intl/server'
import {
  upcomingEvents,
  getResourceDirectory,
  type EventSummary,
  type ResourceSummary,
} from '@/data/browse'
import type { LocationView } from '@/data/relations'
import { lasVegasTimeRange } from '@/fields/lasVegasTime'
import { Link } from '@/i18n/navigation'
import { listingLang, TranslationNote } from './TranslationNote'

export async function AtLocation({
  locations,
  show,
}: {
  locations: LocationView[]
  show: 'events' | 'resources'
}) {
  if (!locations.length) return null
  const locale = await getLocale()
  const t = await getTranslations('Browse')
  const listings: (ResourceSummary | EventSummary)[] =
    show === 'events' ? await upcomingEvents(locale) : await getResourceDirectory(locale)
  const related = listings.filter((listing) =>
    listing.locations.some((l) => locations.some((location) => location.id === l.id)),
  )
  if (!related.length) return null
  return (
    <section className="md:col-span-full">
      <h2>{t(show === 'events' ? 'relatedEvents' : 'relatedResources')}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {related.map((listing) => (
          <li key={listing.slug}>
            <Link
              className="listing-card block h-full p-4"
              href={{
                pathname: show === 'events' ? '/events/[slug]' : '/resources/[slug]',
                params: { slug: listing.slug },
              }}
            >
              <span className="block" lang={listingLang(locale, listing.translationStatus)}>
                {listing.title}
              </span>
              <TranslationNote locale={locale} status={listing.translationStatus} />
              {'startsAt' in listing && (
                <span className="block text-sm font-meta">
                  {lasVegasTimeRange(listing.startsAt, listing.endsAt, locale)} ·{' '}
                  {listing.locations[0].name}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
