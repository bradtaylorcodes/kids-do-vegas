import type { PostgresSchemaHook } from '../../db/schemaHook'

/**
 * Makes Postgres refuse to delete a Category or Location that a Resource uses, rather than
 * clearing the required Category or quietly making the Resource Valley-wide. Payload's
 * default is to clear the link. Old revisions keep the default, so history never blocks a
 * delete. Runs as the adapter's `beforeSchemaInit`, when Payload's table definitions exist
 * but before they are built.
 */
export const restrictResourceLinks: PostgresSchemaHook = ({ adapter, schema }) => {
  const categoryColumn = adapter.rawTables.resources?.columns.category
  const locationsKey = adapter.rawTables.resources_rels?.foreignKeys?.locationsIdFk
  if (!categoryColumn?.reference || !locationsKey) {
    throw new Error('The Resources tables are not built the way restrictResourceLinks expects')
  }
  categoryColumn.reference.onDelete = 'restrict'
  locationsKey.onDelete = 'restrict'
  return schema
}
