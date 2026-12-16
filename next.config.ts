import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import path from 'path'
import { fileURLToPath } from 'url'

import { ingestPath, posthogAssetsHost, posthogIngestHost } from './src/analytics'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // withPayload only keeps Payload external in development. Bundled into each route in
  // production, the admin and the API get separate copies of Payload's error classes, so
  // API validation errors lose their field details and the admin can't mark the field.
  serverExternalPackages: ['payload'],
  env: {
    // A new value for every build, written into the build. `cachedRead` (src/data) puts it in
    // its cache keys off Vercel, so each build starts with an empty data cache: the entries in
    // `.next/cache` outlive a rebuild.
    BUILD_CACHE_KEY: String(Date.now()),
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  // Analytics goes through the site's own domain so ad blockers don't hide visits
  // (src/analytics.ts). PostHog's scripts come from its assets host, events from its API.
  // Next's trailing-slash redirect runs first, so PostHog's `/ingest/e/` takes one 308 to
  // `/ingest/e`, which PostHog also accepts. `skipTrailingSlashRedirect` would avoid it,
  // but public pages rely on that redirect (`/resources/` to `/resources`).
  async rewrites() {
    return [
      { source: `${ingestPath}/static/:path*`, destination: `${posthogAssetsHost}/static/:path*` },
      { source: `${ingestPath}/array/:path*`, destination: `${posthogAssetsHost}/array/:path*` },
      { source: `${ingestPath}/:path*`, destination: `${posthogIngestHost}/:path*` },
    ]
  },
  // Nothing is indexed until launch (M5): previews and the empty production site included.
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]
  },
}

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })
