/**
 * `pnpm batch:check docs/batches/parks-trial`: runs the automatic checks on a research batch,
 * writes `results.json` in its folder and prints a summary. It never touches the database.
 */
import { writeFile } from 'node:fs/promises'
import path from 'node:path'

import { checkBatch } from '../batches/check'
import { readBatch } from '../batches/readBatch'
import { dateInLasVegas } from '../fields/lasVegasTime'

const folder = process.argv[2]
if (!folder) {
  console.error('Give the batch folder, like docs/batches/parks-trial.')
  process.exit(1)
}

try {
  const input = await readBatch(folder)
  const results = checkBatch({ ...input, today: dateInLasVegas(new Date()) })
  await writeFile(path.join(folder, 'results.json'), `${JSON.stringify(results, null, 2)}\n`)

  for (const { candidate, status, problems } of results) {
    console.log(`${status === 'ready' ? 'Ready    ' : 'Needs you'}  ${candidate}`)
    for (const { code, message } of problems) console.log(`             ${code}: ${message}`)
  }

  const chosen = input.candidates.filter(({ decision }) => decision === 'trial')
  const researched = new Set(input.listings.map(({ candidate }) => candidate))
  const waiting = chosen.filter(({ name }) => !researched.has(name))
  const ready = results.filter(({ status }) => status === 'ready')
  console.log(`\n${ready.length} ready, ${results.length - ready.length} need you.`)
  console.log(`${waiting.length} of ${chosen.length} trial candidates not researched yet.`)

  // Shows how many Listings each rule, or set of rules, is holding back by itself.
  const reasons = new Map<string, number>()
  for (const { problems } of results) {
    if (!problems.length) continue
    const key = [...new Set(problems.map(({ code }) => code))].sort().join(' + ')
    reasons.set(key, (reasons.get(key) ?? 0) + 1)
  }
  for (const [key, count] of reasons) console.log(`  ${count} held back by: ${key}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
