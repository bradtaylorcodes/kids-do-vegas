import { detailPaths } from '@/i18n/routing'
import { getLocale, getTranslations } from 'next-intl/server'
import { getDirectoryListings } from '@/data/browse'
import type { LocationView } from '@/data/relations'
import { Link } from '@/i18n/navigation'
import { listingLang, TranslationNote } from './TranslationNote'

export async function AtLocation({ locations }: { locations: LocationView[] }) {
  if (!locations.length) return null
  const locale = await getLocale()
  const t = await getTranslations('Browse')
  const listings = await getDirectoryListings(locale)
  const related = listings.filter((listing) =>
    listing.locations.some((l) => locations.some((location) => location.id === l.id)),
  )
  if (!related.length) return null
  return (
    <section className="md:col-span-full">
      <h2>{t('relatedResources')}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {related.map((listing) => (
          <li key={listing.slug}>
            <Link
              className="listing-card block h-full p-4"
              href={{
                pathname: detailPaths[listing.kind],
                params: { slug: listing.slug },
              }}
            >
              <span className="block" lang={listingLang(locale, listing.translationStatus)}>
                {listing.title}
              </span>
              <TranslationNote locale={locale} status={listing.translationStatus} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
