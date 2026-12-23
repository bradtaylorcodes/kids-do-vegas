import type { APIRequestContext } from '@playwright/test'
import type { CollectionSlug } from 'payload'

/**
 * The one record in a collection whose field has this English value, through the REST API.
 * Signed out, it finds only what visitors can see; pass a signed-in page's `request` for the
 * rest.
 */
export async function findOne<T = { id: number; slug?: string }>(
  request: APIRequestContext,
  collection: CollectionSlug,
  field: string,
  value: string,
): Promise<T> {
  const response = await request.get(`/api/${collection}`, {
    params: { [`where[${field}][equals]`]: value, depth: 0, locale: 'en', draft: 'false' },
  })
  if (!response.ok()) throw new Error(`Finding ${value} in ${collection}: ${response.status()}`)
  const { docs } = (await response.json()) as { docs: T[] }
  if (docs.length !== 1)
    throw new Error(`Expected one ${value} in ${collection}, found ${docs.length}`)
  return docs[0] as T
}

/** Deletes Listings a test made. Tries every one, then fails if any is left behind. */
export async function deleteListings(request: APIRequestContext, ids: number[]): Promise<void> {
  const failed: string[] = []
  for (const id of ids) {
    try {
      const response = await request.delete(`/api/listings/${id}`)
      if (!response.ok()) failed.push(`${id}: ${response.status()}`)
    } catch (error) {
      failed.push(`${id}: ${error}`)
    }
  }
  if (failed.length) throw new Error(`Listings left behind: ${failed.join(', ')}`)
}
