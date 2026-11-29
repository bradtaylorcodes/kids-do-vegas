import { parse } from 'pg-connection-string'

const localHosts = ['localhost', '127.0.0.1', '::1', '[::1]']

/**
 * Why `pnpm seed` must not run against `databaseUrl`, or null if it points at this
 * machine. Parses with the same library `pg` uses, so a `?host=` query parameter
 * (which overrides the URL's hostname) is checked too. Unix sockets count as local.
 */
export const refuseNonLocalDatabase = (databaseUrl: string | undefined): string | null => {
  if (!databaseUrl) return 'DATABASE_URL is not set.'

  const { host, hostaddr } = parse(databaseUrl) as { host?: string | null; hostaddr?: string }
  if (hostaddr) return `DATABASE_URL sets hostaddr "${hostaddr}". Remove it to seed.`
  if (!host || host.startsWith('/') || localHosts.includes(host)) return null
  return `DATABASE_URL points at "${host}", not a local database.`
}
