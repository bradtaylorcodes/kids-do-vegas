import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'

/** The database connection for a write: its transaction's, when it has one. */
const drizzleFor = async (payload: Payload, req?: PayloadRequest) => {
  const adapter = payload.db as unknown as PostgresAdapter
  const transactionID = await req?.transactionID
  return (transactionID && adapter.sessions[transactionID]?.db) || adapter.drizzle
}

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
  const db = await drizzleFor(req.payload, req)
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

/**
 * Sets the Last Verified that visitors see on a published Listing whose latest version is an
 * unpublished draft. Payload keeps the published Listing in the main table and drafts only as
 * versions, so this writes the main table directly, leaving the draft unpublished.
 */
export const setPublishedLastVerified = async ({
  payload,
  req,
  collection,
  id,
  lastVerified,
}: {
  payload: Payload
  req?: PayloadRequest
  collection: string
  id: number | string
  lastVerified: string
}): Promise<void> => {
  const db = await drizzleFor(payload, req)
  await db.execute(
    sql`UPDATE ${sql.identifier(collection)} SET "last_verified" = ${lastVerified}
      WHERE "id" = ${id} AND "_status" = 'published'`,
  )
}
