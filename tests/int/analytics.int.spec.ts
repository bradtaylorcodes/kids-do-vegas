import { describe, expect, it } from 'vitest'

import { analyticsKey, posthogOptions } from '../../src/analytics'

const key = 'phc_project_key'

describe('when analytics loads', () => {
  it('loads on the production deployment', () => {
    expect(analyticsKey({ NEXT_PUBLIC_POSTHOG_KEY: key, VERCEL_ENV: 'production' })).toBe(key)
  })

  it('does not load outside production by default', () => {
    for (const env of [
      { NEXT_PUBLIC_POSTHOG_KEY: key },
      { NEXT_PUBLIC_POSTHOG_KEY: key, NODE_ENV: 'development' },
      // A production build that isn't the production deployment: CI, or `pnpm start` locally.
      { NEXT_PUBLIC_POSTHOG_KEY: key, NODE_ENV: 'production' },
      { NEXT_PUBLIC_POSTHOG_KEY: key, NODE_ENV: 'production', VERCEL_ENV: 'preview' },
      { NEXT_PUBLIC_POSTHOG_KEY: key, VERCEL_ENV: 'development' },
    ]) {
      expect(analyticsKey(env), JSON.stringify(env)).toBeUndefined()
    }
  })

  it('can be enabled for tests', () => {
    expect(analyticsKey({ NEXT_PUBLIC_POSTHOG_KEY: key, ENABLE_ANALYTICS: '1' })).toBe(key)
  })

  it('does not load without a project key', () => {
    expect(analyticsKey({ VERCEL_ENV: 'production' })).toBeUndefined()
    expect(analyticsKey({ ENABLE_ANALYTICS: '1' })).toBeUndefined()
  })
})

describe('PostHog options', () => {
  it('store nothing in the browser and record only page views', () => {
    expect(posthogOptions).toMatchObject({
      api_host: '/ingest',
      persistence: 'memory',
      autocapture: false,
      disable_session_recording: true,
      capture_pageleave: false,
    })
  })
})
