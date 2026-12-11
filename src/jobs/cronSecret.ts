import { timingSafeEqual } from 'node:crypto'

import type { PayloadRequest } from 'payload'

/**
 * Whether the request carries `Authorization: Bearer <CRON_SECRET>`, the header Vercel Cron
 * sends. Any other scheduler can send the same header (ADR 0001). With no CRON_SECRET set,
 * every request is refused.
 */
export const hasCronSecret = (req: Pick<PayloadRequest, 'headers'>): boolean => {
  const secret = process.env.CRON_SECRET
  if (!secret) return false

  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)
  return given.length === expected.length && timingSafeEqual(given, expected)
}
