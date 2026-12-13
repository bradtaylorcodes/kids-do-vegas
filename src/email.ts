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
 * Never sends email. Outside production it logs each email and keeps it in memory
 * for tests. In production it means RESEND_API_KEY is missing, so it logs an error
 * and throws: the caller (e.g. forgot-password) fails instead of reporting success.
 */
const captureAdapter =
  (fromAddress: string, fromName: string, production: boolean): EmailAdapter =>
  ({ payload }) => ({
    name: 'capture',
    defaultFromAddress: fromAddress,
    defaultFromName: fromName,
    sendEmail: async (message) => {
      const log = { to: message.to, subject: message.subject }
      if (production) {
        const error = 'Email not sent: RESEND_API_KEY is not set'
        payload.logger.error(log, error)
        throw new Error(error)
      }
      capturedEmails().push(message)
      payload.logger.info(log, 'Email captured, not sent')
    },
  })

/**
 * Production and previews send email through Resend when RESEND_API_KEY is set.
 * Everywhere else (local development and tests), email is captured and never sent,
 * even if a Resend key is present. EMAIL_CAPTURE forces capture: the test runners
 * set it because CI runs the end-to-end tests against a production build.
 * A production build without the key still starts, so builds and scripts that send
 * no email don't need it, but any attempt to send fails with an error.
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
