import type { TranslationStatus } from '@/fields/translationStatus'
import type { Locale } from '@/i18n/routing'

import { cachedRead } from './cachedRead'
import {
  organizationNameOf,
  payload,
  locationOf,
  translationStatusOf,
  type LocationView,
} from './relations'

/** What an Event page shows. Text fields are in the page's language, or English if missing. */
export interface EventView {
  title: string
  description: string | null
  free: boolean
  priceNote: string | null
  translationStatus: TranslationStatus
  startsAt: string
  endsAt: string
  /** None makes the Event Valley-wide. */
  location: LocationView | null
  organization: string | null
}

/**
 * The Event with this slug, or null. Visitors' access rules decide what is visible, so
 * drafts and Hidden Events never come back. Ended Events still do.
 */
export const getEvent = cachedRead(
  ['listings', 'categories', 'locations', 'areas', 'organizations'],
  async (slug: string, locale: Locale): Promise<EventView | null> => {
    const { docs } = await (
      await payload()
    ).find({
      collection: 'listings',
      where: { kind: { equals: 'event' }, slug: { equals: slug } },
      locale,
      depth: 2,
      limit: 1,
      pagination: false,
      overrideAccess: false,
    })
    const event = docs[0]
    if (!event) return null

    return {
      title: event.title,
      description: event.description ?? null,
      free: event.costTier === 'free',
      priceNote: event.priceNote ?? null,
      translationStatus: translationStatusOf(event.translationStatus),
      startsAt: event.startsAt!,
      endsAt: event.endsAt!,
      location: locationOf(event.locations?.[0]) ?? null,
      organization: organizationNameOf(event.organization),
    }
  },
  { expiresHourly: true },
)
