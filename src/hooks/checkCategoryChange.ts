import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { ValidationError, type CollectionAfterChangeHook } from 'payload'
import { allowedAmenityIds, idOf, inheritedDirectories } from '../fields/classification'
import type { Category } from '../payload-types'

const parentId = (category: Category) => (category.parent ? idOf(category.parent) : null)

/** Runs in the Category save transaction. Reject invalid edits before invalidating caches. */
export const checkCategoryChange: CollectionAfterChangeHook<Category> = async ({
  req,
  doc,
  previousDoc,
  operation,
}) => {
  if (operation === 'create') return doc
  const placementChanged = doc.directories !== previousDoc.directories
  const moved = parentId(doc) !== parentId(previousDoc)
  const remaining = new Set((doc.amenities ?? []).map(idOf))
  const removed = previousDoc.amenities?.some((a) => !remaining.has(idOf(a)))
  if (!placementChanged && !moved && !removed) return doc

  const { docs: categories } = await req.payload.find({
    collection: 'categories',
    req,
    pagination: false,
    depth: 1,
  })
  const byId = new Map(categories.map((c) => [c.id, c]))
  const affected = categories.filter((c) => c.id === doc.id || parentId(c) === doc.id).map(idOf)
  const adapter = req.payload.db as unknown as PostgresAdapter
  const db = req.transactionID ? adapter.sessions[await req.transactionID].db : adapter.drizzle

  // Inspect both the live document and the latest revision. An unpublished edit may
  // refer to different Categories or Amenities. Older revisions stay untouched.
  for (const draft of [false, true]) {
    const { docs } = await req.payload.find({
      collection: 'listings',
      req,
      depth: 0,
      draft,
      pagination: false,
      where: { categories: { in: affected } },
      select: {
        slug: true,
        categories: true,
        amenities: true,
        directoryOverride: true,
        directories: true,
      },
    })
    const updates = new Map<Category['directories'], number[]>()
    for (const listing of docs) {
      const assigned = (listing.categories ?? []).flatMap((c) => byId.get(idOf(c)) ?? [])
      if ((removed || moved) && listing.amenities?.length) {
        const allowed = allowedAmenityIds(assigned)
        if (listing.amenities.some((row) => row.amenity && !allowed.has(idOf(row.amenity)))) {
          throw new ValidationError({
            errors: [
              {
                path: moved ? 'parent' : 'amenities',
                message: `This change would remove access to an Amenity used by ${listing.slug || 'Listing ' + listing.id}. Update the Place or its Categories first.`,
              },
            ],
          })
        }
      }
      if (!placementChanged || listing.directoryOverride) continue
      const placement = inheritedDirectories(assigned)
      if (placement && placement !== listing.directories) {
        const ids = updates.get(placement) ?? []
        ids.push(listing.id)
        updates.set(placement, ids)
      }
    }
    // Update only the derived column. A normal Listing save here could publish a draft,
    // replace pending edits or trigger translation. At most three updates per table.
    for (const [placement, ids] of updates) {
      const targets = sql.join(
        ids.map((id) => sql`${id}`),
        sql`, `,
      )
      await db.execute(
        draft
          ? sql`UPDATE _listings_v SET version_directories=${placement} WHERE latest AND parent_id IN (${targets}) AND version_directory_override IS NULL`
          : sql`UPDATE listings SET directories=${placement} WHERE id IN (${targets}) AND directory_override IS NULL`,
      )
    }
  }
  return doc
}
