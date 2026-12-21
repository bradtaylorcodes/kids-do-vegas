import { unstable_cache } from 'next/cache'

/** The collections public pages show. Each has the `revalidatePublicPages` hook. */
export const publicCollections = [
  'listings',
  'amenities',
  'areas',
  'categories',
  'locations',
  'organizations',
] as const

export type PublicCollection = (typeof publicCollections)[number]

/** Event reads also expire hourly, so Events that have ended drop off lists without a save. */
const eventSeconds = 3600

/**
 * Different for every deployment, so each starts with an empty cache. Off Vercel, the cache
 * lives in `.next/cache`, which a rebuild keeps, so it changes with every build
 * (`next.config.ts`). Tests and scripts have no build, and no cache either.
 */
const deploymentId = () =>
  process.env.VERCEL_DEPLOYMENT_ID ?? process.env.BUILD_CACHE_KEY ?? 'no-build'

/** What `unstable_cache` throws outside a Next request, where there is no cache. */
const noCacheOutsideRequest = (error: unknown) =>
  error instanceof Error && error.message.includes('Invariant: incrementalCache missing')

/**
 * Caches a public read (ADR 0004), tagged with every collection in its result, relationships
 * included: a collection left out leaves pages stale after it changes. The
 * `revalidatePublicPages` hook clears a collection's tag on every save.
 *
 * The cache key holds the deployment ID, so each deploy starts with an empty cache, plus the
 * function's own source and its arguments.
 *
 * Outside a Next request (tests, scripts) there is no cache, so it reads directly.
 */
export function cachedRead<Args extends unknown[], Result>(
  collections: [PublicCollection, ...PublicCollection[]],
  read: (...args: Args) => Promise<Result>,
  { expiresHourly = false } = {},
): (...args: Args) => Promise<Result> {
  const cached = unstable_cache(read, [deploymentId(), ...collections], {
    tags: [...collections],
    revalidate: expiresHourly ? eventSeconds : false,
  })

  return async (...args) => {
    try {
      return await cached(...args)
    } catch (error) {
      if (noCacheOutsideRequest(error)) return read(...args)
      throw error
    }
  }
}
