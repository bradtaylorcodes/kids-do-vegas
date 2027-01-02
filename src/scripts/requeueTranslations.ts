/**
 * `pnpm translate:requeue`: shows which published Automatic Listings would be queued for
 * re-translation (after changing translator instructions or site terms). With `--write`, queues
 * a `translateListing` job for each one. Never touches Edited Listings, drafts, or Listings
 * with a newer draft. Optional positional Listing IDs limit the run to those Listings.
 *
 * It uses the database on this computer unless `--host` names the one DATABASE_URL points at.
 *
 * The npm script sets NODE_ENV=production so Payload never pushes schema; the database must
 * already have the committed migrations applied.
 */
import 'dotenv/config'
import { parseArgs } from 'node:util'
import { getPayload } from 'payload'

import { planRetranslation, queueRetranslation } from '../jobs/requeueTranslations'
import { refuseImportDatabase } from '../seed/localDatabase'

const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

const parseIds = (positionals: string[]): number[] | undefined => {
  if (!positionals.length) return undefined
  const ids = positionals.map((raw) => Number(raw))
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    fail('Listing IDs must be positive integers.')
  }
  return ids
}

const run = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { write: { type: 'boolean', default: false }, host: { type: 'string' } },
  })
  const ids = parseIds(positionals)
  const refusal = refuseImportDatabase(process.env.DATABASE_URL, values.host)
  if (refusal) return fail(`Refusing to requeue: ${refusal}`)

  // Connecting must change nothing: Payload would empty the database if this were left on from
  // elsewhere, and create one whose name was mistyped.
  process.env.PAYLOAD_DROP_DATABASE = 'false'
  const config = await (await import('../payload.config')).default
  const init: typeof config.db.init = (args) =>
    Object.assign(config.db.init(args), { disableCreateDatabase: true })
  const payload = await getPayload({ config: { ...config, db: { ...config.db, init } } })

  const plan = await planRetranslation(payload, { ids })
  console.log(`Database: ${values.host ?? 'this computer'}\n`)
  for (const { id, title } of plan.queue) console.log(`Queue  #${id} ${title}`)
  for (const { id, title, reason } of plan.skip) {
    console.log(`Skip   #${id}${title ? ` ${title}` : ''} — ${reason}`)
  }
  console.log(`\n${plan.queue.length} to queue, ${plan.skip.length} skipped.`)

  if (!values.write) {
    console.log('Nothing was written. Add --write to queue.')
  } else if (plan.queue.length) {
    const queued = await queueRetranslation(payload, plan)
    console.log(
      `Queued ${queued} translateListing jobs. The scheduled job runner (or GET /api/payload-jobs/run) will run them 10 at a time.`,
    )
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
