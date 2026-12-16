import { revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
} from 'payload'

/** What `revalidateTag` throws outside a Next request: in a seed, a script, or a test. */
const nothingToRevalidate = (error: unknown) =>
  error instanceof Error && error.message.includes('Invariant: static generation store missing')

const revalidate = (collection: string) => {
  try {
    // The next visitor sees the change, rather than a stale page while it re-renders.
    revalidateTag(collection, { expire: 0 })
  } catch (error) {
    // Nothing is cached there, and deploys build after seeding.
    if (!nothingToRevalidate(error)) throw error
  }
}

const afterChange: CollectionAfterChangeHook = ({ collection, doc }) => {
  revalidate(collection.slug)
  return doc
}

const afterDelete: CollectionAfterDeleteHook = ({ collection, doc }) => {
  revalidate(collection.slug)
  return doc
}

/**
 * Clears the collection's cache tag on every save and delete, drafts included, so public pages
 * showing it re-render on their next request in both languages (ADR 0004). For every
 * collection that `src/data/` reads.
 */
export const revalidatePublicPages = () =>
  ({
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  }) satisfies CollectionConfig['hooks']

/** The hooks `revalidatePublicPages` adds, to check that a collection has them. */
export const revalidationHooks = { afterChange, afterDelete }
