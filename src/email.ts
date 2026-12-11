import { resendAdapter } from '@payloadcms/email-resend'
import type { EmailAdapter, SendEmailOptions } from 'payload'

const defaultFromName = 'Kids Do Vegas'
const defaultFromAddress = 'noreply@kidsdovegas.com'

// Kept on globalThis so tests and the dev server see one list across module reloads.
const store = globalThis as typeof globalThis & { __capturedEmails?: SendEmailOptions[] }

/** Emails the capture adapter has received since the last clear, oldest first. */
export const capturedEmails = (): SendEmailOptions[] => (store.__capturedEmails ??= [])

export const clearCapturedEmails = (): void => {
  store.__capturedEmails = []
}

/**
 * Logs each email and never sends it. Outside production it also keeps them in
 * memory for tests; in production it only warns, so memory doesn't grow.
 */
const captureAdapter =
  (fromAddress: string, fromName: string, production: boolean): EmailAdapter =>
  ({ payload }) => ({
    name: 'capture',
    defaultFromAddress: fromAddress,
    defaultFromName: fromName,
    sendEmail: async (message) => {
      const log = { to: message.to, subject: message.subject }
      if (production) return payload.logger.warn(log, 'Email not sent: RESEND_API_KEY is not set')
      capturedEmails().push(message)
      payload.logger.info(log, 'Email captured, not sent')
    },
  })

/**
 * Production and previews send email through Resend when RESEND_API_KEY is set.
 * Everywhere else (local development and tests), email is captured and never sent,
 * even if a Resend key is present. EMAIL_CAPTURE forces capture: the test runners
 * set it because CI runs the end-to-end tests against a production build. A production build without the key captures
 * too, with a warning, so builds and scripts that send no email don't need it.
 */
export const emailAdapter = (
  env: Record<string, string | undefined> = process.env,
): EmailAdapter => {
  const fromAddress = env.EMAIL_FROM_ADDRESS || defaultFromAddress
  const fromName = env.EMAIL_FROM_NAME || defaultFromName

  const production = env.NODE_ENV === 'production' && !env.EMAIL_CAPTURE

  if (production && env.RESEND_API_KEY) {
    return resendAdapter({
      apiKey: env.RESEND_API_KEY,
      defaultFromAddress: fromAddress,
      defaultFromName: fromName,
    })
  }
  return captureAdapter(fromAddress, fromName, production)
}
