import type { CollectionAfterChangeHook } from 'payload'
import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Category } from '../payload-types'

// Update only derived columns in the same transaction. Saving Listings through the Local API
// here could publish a pending draft or overwrite it with the live document.
export const refreshPlacement: CollectionAfterChangeHook<Category> = async ({
  req,
  doc,
  previousDoc,
  operation,
}) => {
  if (operation === 'create' || doc.directories === previousDoc.directories) return doc
  const adapter = req.payload.db as unknown as PostgresAdapter
  const db = req.transactionID ? adapter.sessions[await req.transactionID].db : adapter.drizzle
  for (const [table, prefix] of [
    ['listings', ''],
    ['_listings_v', 'version_'],
  ]) {
    const col = (name: string) => sql.identifier(prefix + name)
    await db.execute(sql`
    UPDATE ${sql.identifier(table)} AS l
    SET ${col('directories')} = placements.value::${sql.identifier('enum_' + table + '_' + prefix + 'directories')}
    FROM (
      SELECT r.parent_id, CASE WHEN count(DISTINCT c.directories)>1 THEN 'both'
        ELSE min(c.directories::text) END AS value
      FROM ${sql.identifier(table + '_rels')} r JOIN categories c ON c.id=r.categories_id
      GROUP BY r.parent_id HAVING bool_or(c.id=${doc.id})
    ) placements
    WHERE l.id=placements.parent_id AND l.${col('directory_override')} IS NULL
    ${prefix ? sql`AND l.latest` : sql``}
  `)
  }
  return doc
}
