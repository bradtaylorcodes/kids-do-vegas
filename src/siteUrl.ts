/**
 * The public site's origin, for absolute URLs such as hreflang links. `SITE_URL` wins;
 * otherwise Vercel's production or preview URL, then localhost.
 */
export function siteUrl(): URL {
  if (process.env.SITE_URL) return new URL(process.env.SITE_URL)

  const vercelHost =
    process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL
  if (vercelHost) return new URL(`https://${vercelHost}`)

  return new URL(`http://localhost:${process.env.PORT || 3000}`)
}
