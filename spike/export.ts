/**
 * Throwaway (#83 spike). `pnpm payload run spike/export.ts` writes what the Directory reads
 * show, in both languages, to spike/.data/listings.json, using the same `src/data` reads as
 * `searchDirectory`. Outside a Next request `cachedRead` reads straight from Payload.
 */
import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'node:fs'

import { getCategories, getResourceDirectory, upcomingEvents } from '../src/data/browse'

const out: Record<string, unknown> = {}
for (const locale of ['en', 'es'] as const) {
  const [resources, events, categories] = await Promise.all([
    getResourceDirectory(locale),
    upcomingEvents(locale),
    getCategories(locale),
  ])
  out[locale] = { listings: [...resources, ...events], categories }
}
mkdirSync('spike/.data', { recursive: true })
writeFileSync('spike/.data/listings.json', JSON.stringify(out, null, 2))
console.log('Wrote spike/.data/listings.json')
process.exit(0)
