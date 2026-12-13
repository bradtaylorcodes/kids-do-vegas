import type { PostHogConfig } from 'posthog-js'

/**
 * PostHog analytics: page views and referrers only, with nothing stored in the browser.
 * The script and events go through `/ingest` on the site's own domain (rewrites in
 * next.config.ts), so ad blockers that block PostHog's domains don't hide visits.
 */

/** Where `/ingest` sends requests: PostHog US cloud. */
export const posthogIngestHost = 'https://us.i.posthog.com'
export const posthogAssetsHost = 'https://us-assets.i.posthog.com'

/**
 * The site path analytics goes through. The proxy matcher in src/proxy.ts can't import it
 * (Next reads the matcher statically), so change it there too.
 */
export const ingestPath = '/ingest'

export const posthogScriptPath = `${ingestPath}/static/array.js`

/**
 * Options for `posthog.init`. Anything not needed for page views and referrers is off,
 * so the project's remote settings can't turn it on either. Checked against the types of
 * the `posthog-js` dev dependency: the site loads PostHog's latest script instead, so a
 * typecheck error here can mean PostHog renamed or dropped an option.
 */
export const posthogOptions = {
  api_host: ingestPath,
  // Kept in page memory only: no cookies, localStorage or sessionStorage.
  persistence: 'memory',
  // The first page view, then one for each client-side navigation.
  capture_pageview: 'history_change',
  capture_pageleave: false,
  autocapture: false,
  rageclick: false,
  capture_dead_clicks: false,
  capture_heatmaps: false,
  capture_exceptions: false,
  capture_performance: false,
  disable_session_recording: true,
  disable_surveys: true,
  disable_product_tours: true,
  disable_conversations: true,
  disable_web_experiments: true,
  // No feature flags, and no further scripts (recorder, surveys, site apps).
  advanced_disable_flags: true,
  disable_external_dependency_loading: true,
  // Nothing identifies a visitor, so no person profiles are made. Set explicitly because the
  // script is always PostHog's latest, whose default could change.
  person_profiles: 'identified_only',
} as const satisfies Partial<PostHogConfig>

/**
 * The PostHog project key when analytics should load, otherwise undefined.
 * It loads only on Vercel's production deployment (`VERCEL_ENV=production`), or anywhere
 * `ENABLE_ANALYTICS=1` is set: a production host outside Vercel, or the end-to-end tests.
 * Both need `NEXT_PUBLIC_POSTHOG_KEY`. Public pages are rendered at build time, so these
 * must be set when the app is built, not only when it starts.
 */
export function analyticsKey(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const key = env.NEXT_PUBLIC_POSTHOG_KEY
  if (!key) return undefined
  if (env.VERCEL_ENV === 'production' || env.ENABLE_ANALYTICS === '1') return key
  return undefined
}
