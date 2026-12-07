import type { postgresAdapter } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'

import { oldestAge, youngestAge } from './listing'

type PostgresSchemaHook = NonNullable<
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
 * Adds the Age Range check to each Listing collection's table and its versions table, so it
 * holds on every write path, including drafts, which skip field validation.
 */
export const listingConstraints =
  (collections: string[]): PostgresSchemaHook =>
  ({ schema, extendTable }) => {
    for (const collection of collections) {
      const tables: [string, string][] = [
        [collection, 'age_range'],
        [`_${collection}_v`, 'version_age_range'],
      ]
      for (const [tableName, prefix] of tables) {
        const table = schema.tables[tableName] as PgTableWithColumns<never> | undefined
        if (!table) throw new Error(`Listing table ${tableName} is missing`)
        extendTable({
          table,
          extraConfig: () => ({
            ageRangeCheck: check(
              `${tableName}_age_range_check`,
              ageRangeCheck(`${prefix}_min`, `${prefix}_max`),
            ),
          }),
        })
      }
    }
    return schema
  }
