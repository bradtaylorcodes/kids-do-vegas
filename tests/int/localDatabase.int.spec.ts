import { describe, expect, it } from 'vitest'

import { refuseImportDatabase, refuseNonLocalDatabase } from '../../src/seed/localDatabase'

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
