/**
 * `pnpm translate:preview`: read-only preview of the current translator instructions against
 * published non-Edited Listings in the database (or specific Listing IDs passed as arguments).
 *
 * Calls the configured Translator (`ANTHROPIC_API_KEY`, or `FAKE_TRANSLATOR=1` in tests) and
 * prints a before/after Markdown comparison for each Listing without writing anything to the
 * database or translation cache.
 *
 * Uses the database on this computer unless `--host` names the one DATABASE_URL points at.
 */
import 'dotenv/config'
import { parseArgs } from 'node:util'
import { getPayload, type TypedLocale } from 'payload'

import { planRetranslation } from '../jobs/retranslateListings'
import { translatableText } from '../jobs/translateListing'
import { refuseImportDatabase } from '../seed/localDatabase'
import { translatorFor } from '../translation/translator'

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
    options: { host: { type: 'string' } },
  })
  const ids = parseIds(positionals)
  const refusal = refuseImportDatabase(process.env.DATABASE_URL, values.host)
  if (refusal) return fail(`Refusing to run: ${refusal}`)

  if (!process.env.ANTHROPIC_API_KEY && !process.env.FAKE_TRANSLATOR) {
    return fail('Set ANTHROPIC_API_KEY to preview translations on the real model.')
  }
  const translator = translatorFor()
  if (!translator) return fail('No Translator is configured.')

  process.env.PAYLOAD_DROP_DATABASE = 'false'
  const config = await (await import('../payload.config')).default
  const init: typeof config.db.init = (args) =>
    Object.assign(config.db.init(args), { disableCreateDatabase: true })
  const payload = await getPayload({ config: { ...config, db: { ...config.db, init } } })

  try {
    const plan = await planRetranslation(payload, { ids, includePending: true })
    console.log(`Database: ${values.host ?? 'this computer'}`)
    console.log(`Model: ${translator.model}\n`)

    for (const item of plan.queue) {
      const [enDoc, esDoc] = await Promise.all([
        payload.findByID({
          collection: 'listings',
          id: item.id,
          locale: 'en' as TypedLocale,
          fallbackLocale: false,
          depth: 0,
          draft: false,
        }),
        payload.findByID({
          collection: 'listings',
          id: item.id,
          locale: 'es' as TypedLocale,
          fallbackLocale: false,
          depth: 0,
          draft: false,
        }),
      ])
      const english = translatableText('listings', enDoc)
      const before = translatableText('listings', esDoc)
      const after = await translator.translate(english)

      console.log(`### ${item.title} (${item.id})\n`)
      for (const field of Object.keys(english)) {
        console.log(`- **${field}**`)
        console.log(`  - English: ${english[field]}`)
        console.log(`  - Before: ${before[field] ?? '(none)'}`)
        console.log(`  - After: ${after[field] ?? '(missing)'}`)
      }
      console.log('')
    }

    if (plan.skip.length) {
      console.log('### Skipped\n')
      for (const item of plan.skip) {
        console.log(`- #${item.id} ${item.title}: ${item.reason}`)
      }
      console.log('')
    }

    console.log(
      `Previewed ${plan.queue.length} Listing${plan.queue.length === 1 ? '' : 's'} (${plan.skip.length} skipped). Nothing was written.`,
    )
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
