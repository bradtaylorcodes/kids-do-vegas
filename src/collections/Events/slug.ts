import { dateInLasVegas } from '../../fields/lasVegasTime'
import { firstFreeSlug, slugify, type GenerateSlug } from '../../fields/slug'

/**
 * The title plus the Las Vegas date of the start, like "baby-storytime-2026-12-03", with
 * "-2", "-3" and so on for the same title on the same day. Waits for both.
 */
export const titleAndDate: GenerateSlug = ({ data, req, collection, id }) => {
  const { title, startsAt } = data
  if (typeof title !== 'string' || !slugify(title)) return undefined
  if (typeof startsAt !== 'string' && !(startsAt instanceof Date)) return undefined
  // Leave a start that isn't a date to the field's own validation.
  if (!Number.isFinite(new Date(startsAt).getTime())) return undefined
  const base = `${slugify(title)}-${dateInLasVegas(startsAt)}`
  return firstFreeSlug({ req, collection, base, exceptId: id })
}
