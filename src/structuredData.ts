import { directoryPaths, inDirectory, type Directory } from '@/components/browseFilters'
import type { ListingDetail } from '@/data/details'
import { absoluteUrl, type Href } from '@/i18n/metadata'
import type { Locale } from '@/i18n/routing'

/** One schema.org node, such as a `LocalBusiness`. */
export type StructuredData = { '@type': string; [property: string]: unknown }

export type Crumb = { name: string; href: Href }

type CategoryLink = { name: string; slug: string }

/** The Directory a Category's breadcrumbs go through: Things to Do if it's in both. */
export const directoryOfCategory = (directories: string): Directory | undefined =>
  directoryPaths.find((path) => inDirectory(directories, path))

/** A Category's crumbs, starting with its parent if it has one. */
export const categoryCrumbs = (
  category: CategoryLink,
  parent: CategoryLink | null | undefined,
): Crumb[] =>
  [parent, category].flatMap((c) =>
    c ? [{ name: c.name, href: { pathname: '/categories/[slug]', params: { slug: c.slug } } }] : [],
  )

/** The path to a page from the home page, ending with the page itself. */
export function breadcrumbList(locale: Locale, crumbs: Crumb[]): StructuredData {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(({ name, href }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: absoluteUrl(locale, href),
    })),
  }
}

/**
 * What a Place or Service page describes, in the page's language. A Place is a
 * `LocalBusiness`. A Service is a `Service`, with a `LocalBusiness` for each Location, or the
 * whole valley as its `areaServed` when it has none.
 *
 * `url` is the Listing's page and `valley` the Las Vegas Valley's name.
 */
export function listingData(
  listing: ListingDetail,
  { url, valley }: { url: string; valley: string },
): StructuredData[] {
  const { title, organization } = listing
  const description = listing.description || undefined
  const provider = organization
    ? {
        '@type': 'Organization',
        name: organization.name,
        url: organization.website || undefined,
      }
    : undefined
  const place = listing.kind === 'place'
  const locations = listing.locations.map((location) => ({
    '@type': 'LocalBusiness',
    '@id': `${url}#location-${location.id}`,
    // A Service's Location has its own name, such as the library branch it's offered at.
    name: place ? title : location.name,
    address: location.address,
    // A Service's description, phone and website may not suit its Location, such as a tutor's
    // at a library, so only a Place lists them.
    telephone: place ? listing.phone || undefined : undefined,
    url: place ? listing.website || url : undefined,
    description: listing.hours || listing.schedule || (place ? description : undefined),
    // A Service may use someone else's building, so only a Place belongs to the Organization.
    parentOrganization: place ? provider : undefined,
  }))
  if (place) return locations

  return [
    {
      '@type': 'Service',
      '@id': `${url}#service`,
      name: title,
      description,
      url,
      provider,
      ...(locations.length
        ? {
            availableChannel: locations.map((location) => ({
              '@type': 'ServiceChannel',
              serviceLocation: { '@id': location['@id'] },
            })),
          }
        : { areaServed: { '@type': 'Place', name: valley } }),
    },
    ...locations,
  ]
}
