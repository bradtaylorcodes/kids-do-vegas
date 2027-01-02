/**
 * `pnpm translate:requeue`: shows which published Listings would be queued for automatic
 * re-translation (Automatic and Not translated; skips Edited, drafts, newer drafts, and any
 * Listing with a pending job). Pass optional Listing IDs to target a subset.
 *
 * Add `--write` to queue the `translateListing` jobs. The live app's job runner then translates
 * them (10 per run) and refreshes public pages automatically.
 *
 * Uses the database on this computer unless `--host` names the one DATABASE_URL points at.
 *
 * The npm script sets NODE_ENV=production so Payload never pushes schema; the database must
 * already have the committed migrations applied, as every deploy does.
 */
import 'dotenv/config'
import { parseArgs } from 'node:util'
import { getPayload } from 'payload'

import { planRetranslation, queueRetranslation } from '../jobs/retranslateListings'
import { refuseImportDatabase } from '../seed/localDatabase'

const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

const parseIds = (positionals: string[]): number[] =>
  positionals.map((arg) => {
    if (!/^[1-9]\d*$/.test(arg)) fail(`Invalid Listing ID "${arg}". Pass positive integers.`)
    return Number(arg)
  })

const run = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { write: { type: 'boolean', default: false }, host: { type: 'string' } },
  })
  const ids = parseIds(positionals)
  const refusal = refuseImportDatabase(process.env.DATABASE_URL, values.host)
  if (refusal) return fail(`Refusing to run: ${refusal}`)

  // Connecting must change nothing: Payload would empty the database if this were left on from
  // elsewhere, and create one whose name was mistyped.
  process.env.PAYLOAD_DROP_DATABASE = 'false'
  const config = await (await import('../payload.config')).default
  const init: typeof config.db.init = (args) =>
    Object.assign(config.db.init(args), { disableCreateDatabase: true })
  const payload = await getPayload({ config: { ...config, db: { ...config.db, init } } })

  try {
    const plan = await planRetranslation(payload, { ids })
    console.log(`Database: ${values.host ?? 'this computer'}\n`)
    for (const item of plan.queue) {
      console.log(`Queue #${item.id} ${item.title} (${item.translationStatus})`)
    }
    if (plan.queue.length && plan.skip.length) console.log('')
    for (const item of plan.skip) {
      console.log(`Skip #${item.id} ${item.title}: ${item.reason}`)
    }
    console.log(`\n${plan.queue.length} to queue, ${plan.skip.length} skipped.`)

    if (!values.write) {
      console.log('Nothing was written. Add --write to queue these jobs.')
    } else if (plan.queue.length) {
      const queued = await queueRetranslation(payload, plan)
      const runs = Math.ceil(queued / 10)
      console.log(
        `Queued ${queued} translateListing job${queued === 1 ? '' : 's'}. They will run 10 at a time via the hourly cron or GET /api/payload-jobs/run (~${runs} run${runs === 1 ? '' : 's'}).`,
      )
    }
  } finally {
    await payload.destroy()
  }
}

try {
  await run()
  process.exit(0)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  if (error instanceof Error && error.cause) console.error(error.cause)
  process.exit(1)
}
