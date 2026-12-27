/**
 * `pnpm batch:judge docs/batches/parks-trial`: the second AI pass. Has a separate Claude, which
 * sees only the saved pages and the claims, judge each claim, and writes `support.json`.
 * Runs the Claude Code command on the Editor's computer, signed in as them.
 */
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { readBatch } from '../batches/readBatch'
import { answersJsonSchema, judgeBatch, judgeInstructions, type Ask } from '../batches/support'

const model = 'claude-sonnet-5-6'
const timeout = 5 * 60_000

const folder = process.argv[2]
if (!folder) {
  console.error('Give the batch folder, like docs/batches/parks-trial.')
  process.exit(1)
}

let cost = 0

const ask: Ask = (prompt) =>
  new Promise((resolve, reject) => {
    const claude = spawn(
      'claude',
      [
        '--print',
        // No tools, project instructions, settings or MCP servers: page text can't make it act.
        ...['--safe-mode', '--strict-mcp-config', '--no-session-persistence', '--tools', ''],
        ...['--model', model, '--system-prompt', judgeInstructions],
        ...['--output-format', 'json', '--json-schema', JSON.stringify(answersJsonSchema)],
      ],
      { cwd: tmpdir(), timeout, stdio: ['pipe', 'pipe', 'inherit'] },
    )
    let output = ''
    claude.stdout.setEncoding('utf8').on('data', (chunk: string) => (output += chunk))
    claude.on('error', reject)
    claude.stdin.on('error', reject)
    claude.on('close', (code) => {
      try {
        const result = JSON.parse(output)
        if (code !== 0 || result.is_error) throw new Error(result.result)
        cost += result.total_cost_usd ?? 0
        resolve(result.structured_output)
      } catch (error) {
        reject(new Error(`Claude failed (exit ${code}): ${(error as Error).message}`))
      }
    })
    claude.stdin.end(prompt)
  })

try {
  const verdicts = await judgeBatch(await readBatch(folder), ask)
  await writeFile(path.join(folder, 'support.json'), `${JSON.stringify(verdicts, null, 2)}\n`)
  const doubted = verdicts.filter(({ supported }) => !supported)
  console.log(`${verdicts.length} claims judged, ${doubted.length} not supported.`)
  console.log(`Usage this run, at API prices: $${cost.toFixed(2)}.`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
