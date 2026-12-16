import type { postgresAdapter } from '@payloadcms/db-postgres'

/**
 * A function the Postgres adapter runs while it builds the schema, as `beforeSchemaInit` or
 * `afterSchemaInit` in `src/payload.config.ts`. Used to add constraints and change foreign
 * keys that Payload's field config can't express.
 */
export type PostgresSchemaHook = NonNullable<
  Parameters<typeof postgresAdapter>[0]['afterSchemaInit']
>[number]
