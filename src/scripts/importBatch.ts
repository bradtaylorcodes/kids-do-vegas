/**
 * `pnpm batch:import docs/batches/parks-trial`: shows what importing a research batch would do.
 * With `--write` it then creates each ready Listing, and each higher-risk one the Editor marked all
 * right in `batch:review`, as a draft with its Location and Organization. It never
 * changes or publishes an existing Listing, so it's safe to run again.
 *
 * It uses the database on this computer unless `--host` names the one DATABASE_URL points at.
 *
 * The npm script sets NODE_ENV=production so Payload never pushes schema; the database must
 * already have the committed migrations and `pnpm seed:reference` applied, as every deploy does.
 */
import 'dotenv/config'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { getPayload } from 'payload'

import { ruleNote } from '../batches/display'
import { planImport, runImport, type PlannedListing } from '../batches/importBatch'
import { readBatch, readReview } from '../batches/readBatch'
import { dateInLasVegas } from '../fields/lasVegasTime'
import { refuseImportDatabase } from '../seed/localDatabase'

const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

const describe = ({ data, location, organization }: PlannedListing): string[] => [
  data.title,
  ...(typeof location === 'object' ? [`  New Location: ${location.address}`] : []),
  ...(typeof location === 'number' ? [`  Existing Location ${location}`] : []),
  ...(typeof organization === 'string' ? [`  New Organization: ${organization}`] : []),
  ...(typeof organization === 'number' ? [`  Existing Organization ${organization}`] : []),
  ...(data.evidence ?? []).map(({ fact, value, rule }) => `  ${fact}: ${value}${ruleNote(rule)}`),
  `  Checked against ${data.source.checkedAgainst === 'city-data' ? 'city data' : 'the official website'} on ${data.source.checkedOn!.slice(0, 10)}`,
]

const run = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { write: { type: 'boolean', default: false }, host: { type: 'string' } },
  })
  const [folder] = positionals
  if (!folder || positionals.length > 1) {
    return fail('Give one batch folder, like docs/batches/parks-trial.')
  }
  const refusal = refuseImportDatabase(process.env.DATABASE_URL, values.host)
  if (refusal) return fail(`Refusing to import: ${refusal}`)

  const batch = await readBatch(folder)
  const input = { ...batch, today: dateInLasVegas(new Date()) }
  // Connecting must change nothing: Payload would empty the database if this were left on from
  // elsewhere, and create one whose name was mistyped.
  process.env.PAYLOAD_DROP_DATABASE = 'false'
  const config = await (await import('../payload.config')).default
  const init: typeof config.db.init = (args) =>
    Object.assign(config.db.init(args), { disableCreateDatabase: true })
  const payload = await getPayload({ config: { ...config, db: { ...config.db, init } } })

  const batchName = path.basename(path.resolve(folder))
  const plan = await planImport(payload, batchName, input, await readReview(folder))
  console.log(`Database: ${values.host ?? 'this computer'}\n`)
  for (const planned of plan.create) console.log(`${describe(planned).join('\n')}\n`)
  for (const { candidate, reason } of plan.skip) console.log(`Skipping ${candidate}. ${reason}`)
  console.log(`\n${plan.create.length} to create as drafts, ${plan.skip.length} skipped.`)

  if (!values.write) {
    console.log('Nothing was written. Add --write to import.')
  } else if (plan.create.length) {
    await runImport(payload, plan)
    console.log(`Created ${plan.create.length} drafts. Publish them in the admin.`)
  }
  await payload.destroy()
}

try {
  await run()
  process.exit(0)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  if (error instanceof Error && error.cause) console.error(error.cause)
  process.exit(1)
}
