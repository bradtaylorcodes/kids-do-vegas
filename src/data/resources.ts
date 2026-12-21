import type { TranslationStatus } from '@/fields/translationStatus'
import type { Locale } from '@/i18n/routing'

import { cachedRead } from './cachedRead'
import {
  categoryOf,
  payload,
  locationOf,
  translationStatusOf,
  type LocationView,
} from './relations'

/** What a Resource page shows. Text fields are in the page's language, or English if missing. */
export interface ResourceView {
  title: string
  description: string | null
  free: boolean
  priceNote: string | null
  schedule: string | null
  translationStatus: TranslationStatus
  category: ReturnType<typeof categoryOf>
  /** None makes the Resource Valley-wide. */
  locations: LocationView[]
}

/**
 * The published Resource with this slug, or null. Visitors' access rules decide what is
 * visible, so drafts never come back.
 */
export const getResource = cachedRead(
  ['listings', 'categories', 'locations', 'areas', 'organizations'],
  async (slug: string, locale: Locale): Promise<ResourceView | null> => {
    const { docs } = await (
      await payload()
    ).find({
      collection: 'listings',
      where: { kind: { not_equals: 'event' }, slug: { equals: slug } },
      locale,
      depth: 2,
      limit: 1,
      pagination: false,
      overrideAccess: false,
    })
    const resource = docs[0]
    if (!resource) return null

    return {
      title: resource.title,
      description: resource.description ?? null,
      free: resource.costTier === 'free',
      priceNote: resource.priceNote ?? null,
      schedule: resource.kind === 'service' ? (resource.schedule ?? null) : null,
      translationStatus: translationStatusOf(resource.translationStatus),
      category: categoryOf(resource.categories?.[0]),
      locations: (resource.locations ?? []).flatMap((location) => locationOf(location) ?? []),
    }
  },
)
