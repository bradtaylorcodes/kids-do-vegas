import type { MetadataRoute } from 'next'

import { getAreas, getCategories, getListingLinks } from '@/data/browse'
import { sitemapEntries, type Href } from '@/i18n/metadata'
import { detailPaths, routing } from '@/i18n/routing'

// Rendered per request, from cached reads that every save refreshes. Builds may run before
// the database has a schema, and `SITE_URL` may only be set where the site runs.
export const dynamic = 'force-dynamic'

/** Every page to index, in both languages. Events join with the full calendar, after launch. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [areas, categories, listings] = await Promise.all([
    getAreas(),
    getCategories(routing.defaultLocale),
    getListingLinks(),
  ])
  const pages: Href[] = [
    '/',
    '/about',
    '/things-to-do',
    '/resources',
    '/areas',
    ...areas.map(({ slug }) => ({ pathname: '/areas/[slug]' as const, params: { slug } })),
    ...categories.map(({ slug }) => ({
      pathname: '/categories/[slug]' as const,
      params: { slug },
    })),
    ...listings.map(({ kind, slug }) => ({ pathname: detailPaths[kind], params: { slug } })),
  ]
  return pages.flatMap(sitemapEntries)
}
