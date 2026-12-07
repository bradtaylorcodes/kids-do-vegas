/**
 * Isolation for agents working in parallel git worktrees: each linked worktree
 * gets its own databases and port, written to its `.env` by `pnpm worktree:init`.
 *
 * Imports only Node built-ins, so `pnpm worktree:init` can run before `pnpm install`.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'

// Postgres truncates identifiers longer than 63 bytes.
const maxIdentifierLength = 63

/**
 * The databases a worktree uses, from its directory name (sanitised for Postgres)
 * plus a short hash of its path, so two worktrees with the same name never share.
 */
export const worktreeDatabaseNames = (
  worktreeName: string,
  worktreePath: string,
): { database: string; testDatabase: string } => {
  const hash = createHash('sha256').update(worktreePath).digest('hex').slice(0, 6)
  const prefix = 'kidsdovegas_wt_'
  const suffix = `_${hash}`
  const room = maxIdentifierLength - prefix.length - suffix.length - '_test'.length
  const slug = worktreeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, room)
    .replace(/_+$/, '')
  const database = `${prefix}${slug || 'worktree'}${suffix}`
  return { database, testDatabase: `${database}_test` }
}

export type Worktree = {
  /** True in a linked worktree (`git worktree add`), false in the main checkout. */
  linked: boolean
  root: string
  name: string
}

/**
 * Which checkout `cwd` is in. A linked worktree has its own git dir, separate from
 * the repository's common one. Outside git (such as the Docker image) counts as not linked.
 */
export const detectWorktree = (cwd: string = process.cwd()): Worktree => {
  let output: string
  try {
    output = execFileSync(
      'git',
      ['rev-parse', '--path-format=absolute', '--show-toplevel', '--git-dir', '--git-common-dir'],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    )
  } catch {
    return { linked: false, root: cwd, name: path.basename(cwd) }
  }
  const [root, gitDir, commonDir] = output.trim().split('\n')
  return { linked: gitDir !== commonDir, root, name: path.basename(root) }
}

const databaseName = (url: string | undefined): string | undefined => {
  if (!url) return undefined
  try {
    return decodeURIComponent(new URL(url).pathname.slice(1))
  } catch {
    return undefined
  }
}

/**
 * Why `pnpm test`, `pnpm test:e2e` or `pnpm seed` must not run in this checkout, or
 * null. A linked worktree must use its own databases and port, as written by
 * `pnpm worktree:init`, never fall back to the ones the main checkout shares.
 */
export const refuseUninitialisedWorktree = (
  worktree: Worktree,
  env: Record<string, string | undefined>,
): string | null => {
  if (!worktree.linked) return null

  const own = worktreeDatabaseNames(worktree.name, worktree.root)
  const problems = [
    databaseName(env.DATABASE_URL) !== own.database && `DATABASE_URL must name ${own.database}`,
    databaseName(env.TEST_DATABASE_URL) !== own.testDatabase &&
      `TEST_DATABASE_URL must name ${own.testDatabase}`,
    !env.PORT && 'PORT must be set',
  ].filter(Boolean)
  if (problems.length === 0) return null

  return [
    `This git worktree (${worktree.root}) is not initialised: ${problems.join('; ')}.`,
    'Run `pnpm worktree:init` to give it its own databases and port.',
  ].join('\n')
}

/**
 * A port for this worktree's dev server: above the main checkout's 3000, not in
 * another worktree's `.env`, and free right now.
 */
export const chooseWorktreePort = async (
  claimed: Set<number>,
  isFree: (port: number) => Promise<boolean>,
): Promise<number> => {
  for (let port = 3001; port < 4000; port++) {
    if (!claimed.has(port) && (await isFree(port))) return port
  }
  throw new Error('No free port between 3001 and 3999.')
}
