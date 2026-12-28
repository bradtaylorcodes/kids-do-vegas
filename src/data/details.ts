import type { Locale } from '@/i18n/routing'
import { cachedRead } from './cachedRead'
import { categoryOf, locationOf, payload, translationStatusOf } from './relations'

export type DetailKind = 'place' | 'service'

export const getListingDetail = cachedRead(
  ['listings', 'categories', 'locations', 'areas', 'organizations', 'amenities'],
  async (kind: DetailKind, slug: string, locale: Locale) => {
    const {
      docs: [listing],
    } = await (
      await payload()
    ).find({
      collection: 'listings',
      where: { kind: { equals: kind }, slug: { equals: slug } },
      locale,
      depth: 2,
      limit: 1,
      pagination: false,
      overrideAccess: false,
    })
    if (!listing) return null
    const { organization, source } = listing
    return {
      id: listing.id,
      kind,
      title: listing.title,
      description: listing.description,
      ageRange: listing.ageRange,
      free: listing.costTier === 'free',
      priceNote: listing.priceNote,
      website: listing.website,
      phone: listing.phone,
      lastVerified: listing.lastVerified,
      checked:
        source.kind === 'researched' && source.checkedOn
          ? { on: source.checkedOn, cityData: source.checkedAgainst === 'city-data' }
          : null,
      organization:
        organization && typeof organization === 'object'
          ? { name: organization.name, website: organization.website }
          : null,
      translationStatus: translationStatusOf(listing.translationStatus),
      directories: listing.directories,
      categories: (listing.categories ?? []).flatMap((c) =>
        typeof c === 'number'
          ? []
          : [
              {
                name: c.name,
                slug: c.slug,
                directories: c.directories,
                parent: categoryOf(c.parent),
              },
            ],
      ),
      locations: (listing.locations ?? []).flatMap((l) =>
        typeof l === 'number'
          ? []
          : [{ ...locationOf(l)!, address: l.address, directions: l.directions }],
      ),
      schedule: kind === 'service' ? listing.schedule : null,
      hours: kind === 'place' ? listing.hours : null,
      season: kind === 'place' ? listing.season : null,
      amenities: (listing.amenities ?? []).flatMap(({ amenity, season }) =>
        typeof amenity === 'number' ? [] : [{ id: amenity.id, name: amenity.name, season }],
      ),
    }
  },
)
export type ListingDetail = NonNullable<Awaited<ReturnType<typeof getListingDetail>>>
