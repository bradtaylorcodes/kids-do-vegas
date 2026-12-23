import type { MetadataRoute } from 'next'

import { siteUrl } from '@/siteUrl'

// Rendered per request, so the sitemap's URL uses the `SITE_URL` the site runs with.
export const dynamic = 'force-dynamic'

/** Blocks nothing: a crawler has to fetch a page to see its `X-Robots-Tag: noindex`. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', siteUrl()).href,
  }
}
