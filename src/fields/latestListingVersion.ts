import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { PayloadRequest } from 'payload'

/** What a Listing's hooks need to know about its latest saved version. */
export interface LatestListingVersion {
  lastVerified: null | string
  translationStatus: null | string
}

/**
 * Locks a Listing's row until the write's transaction ends, then reads its latest version,
 * draft or published. Every write to a Listing takes the lock, so two writes can't both
 * decide from the same old values: the second waits for the first to commit, then sees what
 * it wrote. Payload reads the Listing before any lock, so its `originalDoc` can be stale.
 */
export const lockLatestListingVersion = async (
  req: PayloadRequest,
  collection: string,
  id: number | string,
): Promise<LatestListingVersion | undefined> => {
  const adapter = req.payload.db as unknown as PostgresAdapter
  const transactionID = await req.transactionID
  const db = (transactionID && adapter.sessions[transactionID]?.db) || adapter.drizzle
  await db.execute(sql`SELECT 1 FROM ${sql.identifier(collection)} WHERE "id" = ${id} FOR UPDATE`)
  const { rows } = await db.execute(
    sql`SELECT "version_last_verified" AS "lastVerified",
        "version_translation_status" AS "translationStatus"
      FROM ${sql.identifier(`_${collection}_v`)}
      WHERE "parent_id" = ${id} ORDER BY "id" DESC LIMIT 1`,
  )
  const row = rows[0] as
    { lastVerified: Date | null | string; translationStatus: null | string } | undefined
  if (!row) return undefined
  return {
    lastVerified: row.lastVerified ? new Date(row.lastVerified).toISOString() : null,
    translationStatus: row.translationStatus,
  }
}
