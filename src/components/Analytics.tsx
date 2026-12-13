'use client'

import Script from 'next/script'
import React from 'react'

import { posthogOptions, posthogScriptPath } from '@/analytics'

type PostHogGlobal = { init: (key: string, options: typeof posthogOptions) => void }

/**
 * Loads PostHog's script from the site's own `/ingest` path and starts it. Rendered only
 * when `analyticsKey()` returns a key (src/analytics.ts).
 */
export function Analytics({ apiKey }: { apiKey: string }) {
  return (
    <Script
      src={posthogScriptPath}
      strategy="afterInteractive"
      onLoad={() => {
        const posthog = (window as Window & { posthog?: PostHogGlobal }).posthog
        posthog?.init(apiKey, posthogOptions)
      }}
    />
  )
}
