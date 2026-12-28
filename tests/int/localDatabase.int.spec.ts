import { afterEach, describe, expect, it, vi } from 'vitest'

import { refuseImportDatabase, refuseNonLocalDatabase } from '../../src/seed/localDatabase'

afterEach(() => vi.unstubAllEnvs())

describe('the seed only runs against a local database', () => {
  it.each([
    'postgres://postgres:postgres@localhost:5432/kidsdovegas',
    'postgres://postgres:postgres@127.0.0.1:5432/kidsdovegas',
    'postgres://postgres:postgres@[::1]:5432/kidsdovegas',
    'postgres:///kidsdovegas?host=/var/run/postgresql',
  ])('allows %s', (url) => {
    expect(refuseNonLocalDatabase(url)).toBeNull()
  })

  it.each([
    ['a remote host', 'postgres://u:p@db.example.com/kidsdovegas', /db\.example\.com/],
    [
      'a ?host= override',
      'postgres://u:p@localhost/kidsdovegas?host=db.example.com',
      /db\.example\.com/,
    ],
    ['a hostaddr', 'postgres://u:p@localhost/kidsdovegas?hostaddr=10.0.0.5', /hostaddr/],
    ['a missing DATABASE_URL', undefined, /not set/],
    ['an empty DATABASE_URL', '', /not set/],
  ])('refuses %s', (_case, url, reason) => {
    expect(refuseNonLocalDatabase(url)).toMatch(reason)
  })

  it('refuses a URL without a host when PGHOST is remote, since pg would connect to that', () => {
    vi.stubEnv('PGHOST', 'db.example.com')
    expect(refuseNonLocalDatabase('postgres:///kidsdovegas')).toMatch(/db\.example\.com/)
    expect(refuseImportDatabase('postgres:///kidsdovegas', undefined)).toMatch(/db\.example\.com/)
  })
})

describe('refuseImportDatabase', () => {
  const local = 'postgres://postgres:postgres@127.0.0.1:5432/kidsdovegas'
  const remote = 'postgres://user:pass@db.example.com/kidsdovegas'

  it('allows this machine, and another database only when it is named', () => {
    expect(refuseImportDatabase(local, undefined)).toBeNull()
    expect(refuseImportDatabase(remote, 'db.example.com')).toBeNull()
  })

  it.each([
    [undefined, undefined],
    [remote, undefined],
    [remote, 'other.example.com'],
    [local, 'db.example.com'],
    [`${local}?host=db.example.com`, undefined],
    [`${remote}?hostaddr=10.0.0.1`, 'db.example.com'],
  ])('refuses %s with the host %s', (url, host) => {
    expect(refuseImportDatabase(url, host)).toMatch(/DATABASE_URL/)
  })
})
