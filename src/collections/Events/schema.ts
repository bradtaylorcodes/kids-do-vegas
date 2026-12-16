import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'

import type { PostgresSchemaHook } from '../../db/schemaHook'

/**
 * Makes Postgres refuse to delete a Location that an Event uses, rather than quietly making
 * the Event Valley-wide. Old revisions keep Payload's default of clearing the link. Runs as
 * the adapter's `beforeSchemaInit`, like `restrictResourceLinks`.
 */
export const restrictEventLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const locationColumn = adapter.rawTables.events?.columns.location
  if (!locationColumn?.reference) {
    throw new Error('The Events table is not built the way restrictEventLinks expects')
  }
  locationColumn.reference.onDelete = 'restrict'
  return schema
}

/**
 * Postgres checks that every stored Event, including drafts, ends at or after its start, and
 * that a published Event has its times, in Las Vegas time. Runs as the adapter's
 * `afterSchemaInit`.
 */
export const eventConstraints: PostgresSchemaHook = ({ schema, extendTable }) => {
  const tables: [string, string][] = [
    ['events', ''],
    ['_events_v', 'version_'],
  ]
  for (const [tableName, prefix] of tables) {
    const table = schema.tables[tableName] as PgTableWithColumns<never> | undefined
    if (!table) throw new Error(`Event table ${tableName} is missing`)
    const column = (name: string) => `"${prefix}${name}"`
    extendTable({
      table,
      extraConfig: () => ({
        endsAfterStartCheck: check(
          `${tableName}_ends_after_start_check`,
          sql.raw(
            `${column('starts_at')} IS NULL OR ${column('ends_at')} IS NULL OR ${column('ends_at')} >= ${column('starts_at')}`,
          ),
        ),
        ...(prefix
          ? {}
          : {
              publishedTimesCheck: check(
                `${tableName}_published_times_check`,
                sql.raw(
                  `"_status" IS DISTINCT FROM 'published' OR ("starts_at" IS NOT NULL AND "startsat_tz" IS NOT NULL AND "ends_at" IS NOT NULL AND "endsat_tz" IS NOT NULL)`,
                ),
              ),
            }),
      }),
    })
  }
  return schema
}
