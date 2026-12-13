/**
 * PostHog analytics: page views and referrers only, with nothing stored in the browser.
 * The script and events go through `/ingest` on the site's own domain (rewrites in
 * next.config.ts), so ad blockers that block PostHog's domains don't hide visits.
 */

/** Where `/ingest` sends requests: PostHog US cloud. */
export const posthogIngestHost = 'https://us.i.posthog.com'
export const posthogAssetsHost = 'https://us-assets.i.posthog.com'

export const posthogScriptPath = '/ingest/static/array.js'

/**
 * Options for `posthog.init`. Anything not needed for page views and referrers is off,
 * so the project's remote settings can't turn it on either.
 */
export const posthogOptions = {
  api_host: '/ingest',
  ui_host: 'https://us.posthog.com',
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
  person_profiles: 'identified_only',
} as const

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
