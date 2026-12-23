import { createHmac, timingSafeEqual } from 'node:crypto'
import { ValidationError, type Payload } from 'payload'
import { problemReportReasons } from './collections/ProblemReports'
import { detailPaths } from './i18n/routing'
import { siteUrl } from './siteUrl'

export function reportToken(listing: number, time = Date.now()) {
  const signature = createHmac('sha256', process.env.PAYLOAD_SECRET!)
    .update(`problem-report:${listing}:${time}`)
    .digest('base64url')
  return `${time}.${signature}`
}

function tooFast(listing: number, token: string) {
  const time = Number(token.split('.')[0])
  if (!Number.isSafeInteger(time) || Date.now() - time < 3000) return true
  const expected = Buffer.from(reportToken(listing, time))
  const actual = Buffer.from(token)
  return actual.length !== expected.length || !timingSafeEqual(actual, expected)
}

export type ReportState =
  | 'sent'
  | 'unavailable'
  | {
      token: string
      error?: 'invalidReason' | 'missingMessage' | 'invalidEmail'
      reason?: string
      message?: string
      email?: string
    }

export async function submitProblemReport(
  payload: Payload,
  listing: number,
  form: FormData,
): Promise<ReportState> {
  const field = (key: string) => {
    const value = form.get(key)
    return typeof value === 'string' ? value.trim() : ''
  }
  const token = field('token')
  if (form.get('company') || tooFast(listing, token)) return 'sent'

  const reason = field('reason')
  const message = field('message')
  const email = field('email')
  const values = { token, reason, message, email }
  const option = problemReportReasons.find(({ value }) => value === reason)
  if (!option) return { ...values, error: 'invalidReason' }
  if (!message) return { ...values, error: 'missingMessage' }

  const doc = await payload.findByID({
    collection: 'listings',
    id: listing,
    locale: 'en',
    depth: 0,
    overrideAccess: false,
    disableErrors: true,
  })
  if (!doc) return 'unavailable'

  let report
  try {
    report = await payload.create({
      collection: 'problem-reports',
      data: { listing, reason: option.value, message, email: email || undefined, status: 'open' },
    })
  } catch (error) {
    // Use the collection's email validator so the form accepts exactly what Payload stores.
    if (error instanceof ValidationError && error.data.errors.some((e) => e.path === 'email'))
      return { ...values, error: 'invalidEmail' }
    throw error
  }

  const { docs: editors } = await payload.find({
    collection: 'users',
    where: { role: { equals: 'editor' } },
    pagination: false,
    depth: 0,
  })
  const path = detailPaths[doc.kind].replace('[slug]', encodeURIComponent(doc.slug))
  const text = [
    doc.title,
    option.label,
    message,
    ...(email ? [`Reporter: ${email}`] : []),
    `Listing: ${new URL(path, siteUrl())}`,
    `Report: ${new URL('/admin/collections/problem-reports/' + report.id, siteUrl())}`,
  ].join('\n\n')
  await Promise.all(
    editors.map(({ email: to }) =>
      payload.sendEmail({
        to,
        subject: `Problem report: ${doc.title}`,
        text,
      }),
    ),
  )
  return 'sent'
}
