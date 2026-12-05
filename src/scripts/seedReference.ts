/**
 * `pnpm seed:reference`: creates any missing launch Areas and Categories. Runs on every
 * deploy, after migrations (`pnpm build:deploy` and the Docker image's start command).
 * Matches records by slug and never changes existing ones, so it is safe to re-run.
 *
 * The npm script sets NODE_ENV=production so Payload never pushes schema; the
 * database must already have the committed migrations applied.
 */
import 'dotenv/config'
import { getPayload } from 'payload'

import { seedReference } from '../seed/reference'

const { default: config } = await import('../payload.config')
const payload = await getPayload({ config })

await seedReference(payload)
await payload.destroy()
process.exit(0)
