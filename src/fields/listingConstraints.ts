import type { postgresAdapter } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'
import type { CollectionSlug } from 'payload'

import { oldestAge, youngestAge } from './listing'

export type PostgresSchemaHook = NonNullable<
  Parameters<typeof postgresAdapter>[0]['afterSchemaInit']
>[number]

/**
 * The Postgres check that a stored Age Range is whole years from 0 to 18 with min ≤ max.
 * Either end may be empty, since drafts can be incomplete, but whatever is stored is valid.
 */
const ageRangeCheck = (min: string, max: string) =>
  sql.raw(
    [
      `("${min}" IS NULL OR ("${min}" BETWEEN ${youngestAge} AND ${oldestAge} AND "${min}" = trunc("${min}")))`,
      `("${max}" IS NULL OR ("${max}" BETWEEN ${youngestAge} AND ${oldestAge} AND "${max}" = trunc("${max}")))`,
      `("${min}" IS NULL OR "${max}" IS NULL OR "${min}" <= "${max}")`,
    ].join(' AND '),
  )

/**
 * The Postgres check that a collected Listing names its Collector, its ID at the Source, and
 * its Source URL. A Collector always knows these, so even its drafts have them.
 */
const collectedSourceCheck = (prefix: string) => {
  const filledIn = ['collector', 'source_id', 'url'].map(
    (field) => `coalesce("${prefix}_${field}", '') <> ''`,
  )
  return sql.raw(`"${prefix}_kind" IS DISTINCT FROM 'collected' OR (${filledIn.join(' AND ')})`)
}

/**
 * The Postgres check that a hand-entered Listing has a Last Verified date and any other has
 * none (`lastVerified.ts`).
 */
const lastVerifiedCheck = (prefix: string) =>
  sql.raw(
    `coalesce("${prefix}source_kind" = 'hand-entered', false) = ("${prefix}last_verified" IS NOT NULL)`,
  )

/**
 * Adds the Age Range, collected-Source and Last Verified checks to each Listing collection's table and its
 * versions table, so they hold on every write path, including drafts, which skip field
 * validation. Every Listing collection must be listed here. Table and column names follow
 * Payload's naming: `_<collection>_v` for versions, whose columns start with `version_`.
 */
export const listingConstraints =
  (collections: CollectionSlug[]): PostgresSchemaHook =>
  ({ schema, extendTable }) => {
    for (const collection of collections) {
      const tables: [string, string][] = [
        [collection, ''],
        [`_${collection}_v`, 'version_'],
      ]
      for (const [tableName, prefix] of tables) {
        const table = schema.tables[tableName] as PgTableWithColumns<never> | undefined
        if (!table) throw new Error(`Listing table ${tableName} is missing`)
        extendTable({
          table,
          extraConfig: () => ({
            ageRangeCheck: check(
              `${tableName}_age_range_check`,
              ageRangeCheck(`${prefix}age_range_min`, `${prefix}age_range_max`),
            ),
            collectedSourceCheck: check(
              `${tableName}_collected_source_check`,
              collectedSourceCheck(`${prefix}source`),
            ),
            lastVerifiedCheck: check(`${tableName}_last_verified_check`, lastVerifiedCheck(prefix)),
          }),
        })
      }
    }
    return schema
  }
