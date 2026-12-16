import { sql } from '@payloadcms/db-postgres/drizzle'
import { check, type PgTableWithColumns } from '@payloadcms/db-postgres/drizzle/pg-core'

import type { PostgresSchemaHook } from '../../db/schemaHook'

/**
 * Makes Postgres delete a Listing's Problem Reports with it, on every write path, rather
 * than leaving reports about nothing. Runs as the adapter's `beforeSchemaInit`, like
 * `restrictResourceLinks`.
 */
export const cascadeProblemReportLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const columns = adapter.rawTables.problem_reports?.columns
  if (!columns?.resource?.reference || !columns.event?.reference) {
    throw new Error(
      'The Problem Reports table is not built the way cascadeProblemReportLinks expects',
    )
  }
  columns.resource.reference.onDelete = 'cascade'
  columns.event.reference.onDelete = 'cascade'
  return schema
}

/**
 * Postgres checks that every Problem Report links to exactly one Listing: a Resource or an
 * Event. Runs as the adapter's `afterSchemaInit`.
 */
export const problemReportConstraints: PostgresSchemaHook = ({ schema, extendTable }) => {
  const table = schema.tables.problem_reports as PgTableWithColumns<never> | undefined
  if (!table) throw new Error('The Problem Reports table is missing')
  extendTable({
    table,
    extraConfig: () => ({
      oneListingCheck: check(
        'problem_reports_one_listing_check',
        sql.raw('num_nonnulls("resource_id", "event_id") = 1'),
      ),
    }),
  })
  return schema
}
