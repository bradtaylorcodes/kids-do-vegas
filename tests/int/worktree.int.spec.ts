import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  chooseWorktreePort,
  detectWorktree,
  refuseUninitialisedWorktree,
  worktreeDatabaseNames,
} from '../../src/worktree/worktree'

describe('worktree database names', () => {
  it('derives both database names from the worktree name', () => {
    expect(worktreeDatabaseNames('feature-x', '/repos/feature-x')).toEqual({
      database: expect.stringMatching(/^kidsdovegas_wt_feature_x_[0-9a-f]{6}$/),
      testDatabase: expect.stringMatching(/^kidsdovegas_wt_feature_x_[0-9a-f]{6}_test$/),
    })
  })

  it.each([
    [
      'upper case and symbols',
      'Fix/Login-Page.v2',
      /^kidsdovegas_wt_fix_login_page_v2_[0-9a-f]{6}$/,
    ],
    ['only symbols', '---', /^kidsdovegas_wt_worktree_[0-9a-f]{6}$/],
    ['non-ASCII letters', 'café-münchen', /^kidsdovegas_wt_caf_m_nchen_[0-9a-f]{6}$/],
  ])('sanitises %s', (_case, name, expected) => {
    expect(worktreeDatabaseNames(name, '/repos/x').database).toMatch(expected)
  })

  it('keeps long names within Postgres’s 63-byte identifier limit', () => {
    const { database, testDatabase } = worktreeDatabaseNames('a'.repeat(100), '/repos/long')
    expect(testDatabase).toHaveLength(63)
    expect(testDatabase).toBe(`${database}_test`)
    expect(database).toMatch(/^kidsdovegas_wt_a+_[0-9a-f]{6}$/)
  })

  it('gives worktrees with the same name at different paths different databases', () => {
    expect(worktreeDatabaseNames('wip', '/one/wip').database).not.toBe(
      worktreeDatabaseNames('wip', '/two/wip').database,
    )
  })
})

describe('worktree detection', () => {
  let dir: string
  let main: string
  let linked: string

  beforeAll(() => {
    dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'kdv-worktree-')))
    main = path.join(dir, 'main')
    linked = path.join(dir, 'agent-one')
    const git = (...args: string[]) => execFileSync('git', args, { cwd: main, stdio: 'ignore' })
    execFileSync('git', ['init', '--quiet', main])
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '--allow-empty', '-qm', 'init')
    git('worktree', 'add', '--quiet', '-b', 'agent-one', linked)
  })

  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('treats the main checkout as not linked', () => {
    expect(detectWorktree(main)).toEqual({ linked: false, root: main, name: 'main' })
  })

  it('recognises a linked worktree, from its root or a subdirectory', () => {
    const expected = { linked: true, root: linked, name: 'agent-one' }
    expect(detectWorktree(linked)).toEqual(expected)
    execFileSync('mkdir', ['-p', path.join(linked, 'src')])
    expect(detectWorktree(path.join(linked, 'src'))).toEqual(expected)
  })

  it('treats a directory outside git as not linked, as in the Docker image', () => {
    const outside = mkdtempSync(path.join(dir, 'plain-'))
    expect(detectWorktree(outside)).toEqual({
      linked: false,
      root: outside,
      name: path.basename(outside),
    })
  })
})

describe('an uninitialised linked worktree is refused', () => {
  const worktree = { linked: true, root: '/repos/agent-one', name: 'agent-one' }
  const { database, testDatabase } = worktreeDatabaseNames('agent-one', '/repos/agent-one')
  const url = (name: string) => `postgres://postgres:postgres@127.0.0.1:5432/${name}`
  const initialised = {
    DATABASE_URL: url(database),
    TEST_DATABASE_URL: url(testDatabase),
    PORT: '3007',
  }

  it('allows a worktree whose .env names its own databases and a port', () => {
    expect(refuseUninitialisedWorktree(worktree, initialised)).toBeNull()
  })

  it('allows the main checkout with the shared databases, or none set', () => {
    const main = { ...worktree, linked: false }
    expect(refuseUninitialisedWorktree(main, {})).toBeNull()
    expect(
      refuseUninitialisedWorktree(main, {
        DATABASE_URL: url('kidsdovegas'),
        TEST_DATABASE_URL: url('kidsdovegas_test'),
      }),
    ).toBeNull()
  })

  it.each([
    ['no .env', {}],
    ['the main checkout’s .env', { DATABASE_URL: url('kidsdovegas'), PORT: '3000' }],
    ['no TEST_DATABASE_URL', { ...initialised, TEST_DATABASE_URL: undefined }],
    ['the shared test database', { ...initialised, TEST_DATABASE_URL: url('kidsdovegas_test') }],
    ['another worktree’s databases', { ...initialised, DATABASE_URL: url('kidsdovegas_wt_x') }],
    ['no PORT', { ...initialised, PORT: undefined }],
  ])('refuses %s, pointing to pnpm worktree:init', (_case, env) => {
    expect(refuseUninitialisedWorktree(worktree, env)).toMatch(/pnpm worktree:init/)
  })
})

describe('worktree port', () => {
  it('skips 3000, ports other worktrees claim, and ports in use', async () => {
    const inUse = new Set([3002])
    const port = await chooseWorktreePort(new Set([3001, 3003]), async (p) => !inUse.has(p))
    expect(port).toBe(3004)
  })
})
