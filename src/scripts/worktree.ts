/**
 * `pnpm worktree:init` and `pnpm worktree:clean`: give a linked git worktree its own
 * databases and port, and drop those databases before the worktree is removed.
 *
 * Run by Node directly (not tsx), because `init` runs before `pnpm install`.
 * So only Node built-ins are imported at the top; `clean` loads its dependencies.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import path from 'node:path'

import { chooseWorktreePort, detectWorktree, worktreeDatabaseNames } from '../worktree/worktree.ts'

const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

/** Reads KEY=value lines; enough for the `.env` files this script writes. */
const readEnvFile = (file: string): Record<string, string> => {
  if (!existsSync(file)) return {}
  const entries = readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/))
    .filter((match) => match !== null)
    .map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, '$2')])
  return Object.fromEntries(entries)
}

const isPortFree = (port: number): Promise<boolean> =>
  new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen(port, () => server.close(() => resolve(true)))
  })

/** Ports already written to the `.env` of the repository's other worktrees. */
const portsClaimedByOtherWorktrees = (root: string): Set<number> => {
  const list = execFileSync('git', ['worktree', 'list', '--porcelain'], {
    cwd: root,
    encoding: 'utf8',
  })
  const roots = list
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => line.slice('worktree '.length))
    .filter((other) => path.resolve(other) !== path.resolve(root))
  const ports = roots.map((other) => Number(readEnvFile(path.join(other, '.env')).PORT))
  return new Set(ports.filter(Number.isInteger))
}

const worktree = detectWorktree()
if (!worktree.linked) {
  fail(
    'This is the main checkout, not a linked git worktree. It keeps the shared .env and databases.',
  )
}
const envFile = path.join(worktree.root, '.env')
const names = worktreeDatabaseNames(worktree.name, worktree.root)

const init = async () => {
  const existing = readEnvFile(envFile)
  // Re-running keeps the port and secret, so a running dev server stays valid.
  const port =
    existing.PORT ??
    (await chooseWorktreePort(portsClaimedByOtherWorktrees(worktree.root), isPortFree))
  const env = {
    ...existing,
    DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:5432/${names.database}`,
    TEST_DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:5432/${names.testDatabase}`,
    PORT: String(port),
    PAYLOAD_SECRET: existing.PAYLOAD_SECRET ?? randomBytes(24).toString('hex'),
  }
  writeFileSync(
    envFile,
    [
      `# Written by \`pnpm worktree:init\` for the worktree "${worktree.name}".`,
      ...Object.entries(env).map(([key, value]) => `${key}=${value}`),
      '',
    ].join('\n'),
  )
  console.log(`Wrote ${envFile}:`)
  console.log(`  databases ${names.database}, ${names.testDatabase}; dev server port ${port}`)

  const install = spawnSync('pnpm', ['install'], { cwd: worktree.root, stdio: 'inherit' })
  if (install.status !== 0) fail('pnpm install failed.')
}

const clean = async () => {
  const { default: pg } = await import('pg')
  const { refuseNonLocalDatabase } = await import('../seed/localDatabase.ts')

  const env = { ...readEnvFile(envFile), ...process.env }
  const url = env.DATABASE_URL
  const refusal = refuseNonLocalDatabase(url)
  if (refusal) fail(`Refusing to drop databases: ${refusal}`)

  // Connect to the server's maintenance database, since a database can't drop itself.
  const server = new URL(url as string)
  server.pathname = '/postgres'
  const client = new pg.Client({ connectionString: server.toString() })
  await client.connect()
  try {
    // Only this worktree's own databases, whatever else the .env names.
    for (const database of [names.database, names.testDatabase]) {
      await client.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`)
      console.log(`Dropped ${database} (if it existed).`)
    }
  } finally {
    await client.end()
  }
}

const command = process.argv[2]
if (command === 'init') await init()
else if (command === 'clean') await clean()
else fail('Usage: node src/scripts/worktree.ts init|clean')
