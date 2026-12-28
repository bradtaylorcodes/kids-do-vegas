import { parse } from 'pg-connection-string'

const localHosts = ['localhost', '127.0.0.1', '::1', '[::1]']

/** The host `pg` would connect to. Without one in the URL, it uses PGHOST. */
const hostIn = (databaseUrl: string) => {
  const { host, hostaddr } = parse(databaseUrl) as { host?: string | null; hostaddr?: string }
  return { host: host || process.env.PGHOST, hostaddr }
}

/**
 * Why `pnpm seed` must not run against `databaseUrl`, or null if it points at this
 * machine. Parses with the same library `pg` uses, so a `?host=` query parameter
 * (which overrides the URL's hostname) is checked too. Unix sockets count as local.
 */
export const refuseNonLocalDatabase = (databaseUrl: string | undefined): string | null => {
  if (!databaseUrl) return 'DATABASE_URL is not set.'

  const { host, hostaddr } = hostIn(databaseUrl)
  if (hostaddr) return `DATABASE_URL sets hostaddr "${hostaddr}". Remove it to seed.`
  if (!host || host.startsWith('/') || localHosts.includes(host)) return null
  return `DATABASE_URL points at "${host}", not a local database.`
}

/**
 * Why the research import must not run against `databaseUrl`, or null if it may. This machine is
 * always fine. Any other database, production included, has to be named in `host`, so a leftover
 * DATABASE_URL is never enough.
 */
export const refuseImportDatabase = (
  databaseUrl: string | undefined,
  host: string | undefined,
): string | null => {
  const refusal = refuseNonLocalDatabase(databaseUrl)
  if (!refusal) return host ? `DATABASE_URL points at this computer, not "${host}".` : null
  if (!databaseUrl) return refusal
  const { host: actual, hostaddr } = hostIn(databaseUrl)
  if (hostaddr) return refusal
  return host === actual ? null : `${refusal} To use it anyway, add --host=${actual}.`
}
