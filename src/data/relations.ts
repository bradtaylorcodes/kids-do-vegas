import config from '@payload-config'
import { getPayload } from 'payload'

import type { TranslationStatus } from '@/fields/translationStatus'
import type { Area, Category, Location, Organization } from '@/payload-types'

/** The Payload instance public reads go through. */
export const payload = () => getPayload({ config })

/** A related record, if the read populated it. */
const populated = <T extends object>(value: number | T | null | undefined): T | undefined =>
  value && typeof value === 'object' ? value : undefined

/** A Location as a page shows it: its name and its Area's name. */
export interface LocationView {
  id: number
  name: string
  area: string | null
}

/** How a page names a Location: "Clark County Library, East", or just its name with no Area. */
export const locationLabel = ({ name, area }: LocationView): string =>
  area ? `${name}, ${area}` : name

export const locationOf = (
  value: number | Location | null | undefined,
): LocationView | undefined => {
  const location = populated(value)
  if (!location) return undefined
  return {
    id: location.id,
    name: location.name,
    area: populated<Area>(location.area)?.name ?? null,
  }
}

export const categoryOf = (value: number | Category | null | undefined) => {
  const category = populated(value)
  return category ? { name: category.name, slug: category.slug } : null
}

export const organizationNameOf = (
  value: number | Organization | null | undefined,
): string | null => populated(value)?.name ?? null

/** Not translated until the Listing has been saved with a Translation Status. */
export const translationStatusOf = (value: TranslationStatus | null | undefined) =>
  value ?? 'not-translated'
