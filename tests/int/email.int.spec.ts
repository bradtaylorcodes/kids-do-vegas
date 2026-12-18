import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { capturedEmails, clearCapturedEmails, emailAdapter } from '../../src/email'
import { siteUrl } from '../../src/siteUrl'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
})

afterAll(async () => {
  await payload.destroy()
})

beforeEach(() => {
  clearCapturedEmails()
})

describe('sending email in tests', () => {
  it('captures an email sent through Payload instead of sending it', async () => {
    await payload.sendEmail({
      to: 'editor@example.com',
      subject: 'New Problem Report',
      html: '<p>Someone reported a problem.</p>',
    })

    expect(capturedEmails()).toEqual([
      expect.objectContaining({
        to: 'editor@example.com',
        subject: 'New Problem Report',
        html: '<p>Someone reported a problem.</p>',
      }),
    ])
  })
})

describe('the password-reset email', () => {
  const editor = { email: 'editor@example.com', password: 'correct-horse-battery' }

  beforeEach(async () => {
    await clearCollection(payload, 'users')
    await payload.create({
      collection: 'users',
      data: { ...editor, role: 'editor' },
      overrideAccess: true,
    })
  })

  it('links to the reset page with an absolute URL on the site origin', async () => {
    await payload.forgotPassword({ collection: 'users', data: { email: editor.email } })

    const [email] = capturedEmails()
    const link = String(email?.html).match(/href="([^"]+)"/)?.[1]
    expect(link).toBeDefined()
    const url = new URL(link!) // throws if the link is relative
    expect(url.origin).toBe(siteUrl().origin)
    expect(url.pathname).toMatch(/^\/admin\/reset\/[^/]+$/)
  })
})

const adapterName = (env: Record<string, string | undefined>): string =>
  emailAdapter(env)({ payload }).name

describe('choosing the email adapter', () => {
  const resendVariables = { RESEND_API_KEY: 're_test_key', EMAIL_FROM_ADDRESS: 'hi@example.com' }

  it('uses Resend in production and previews when its variables are set', () => {
    expect(adapterName({ NODE_ENV: 'production', ...resendVariables })).toBe('resend-rest')
  })

  it('captures email in local development, even with Resend variables set', () => {
    expect(adapterName({ NODE_ENV: 'development', ...resendVariables })).toBe('capture')
  })

  it('captures email in tests, even with Resend variables set', () => {
    expect(adapterName({ NODE_ENV: 'test', ...resendVariables })).toBe('capture')
  })

  it('captures email in a production build run by the tests, even with Resend variables set', () => {
    expect(adapterName({ NODE_ENV: 'production', EMAIL_CAPTURE: '1', ...resendVariables })).toBe(
      'capture',
    )
  })

  it('refuses to send in production when Resend is not configured', async () => {
    const adapter = emailAdapter({ NODE_ENV: 'production' })({ payload })

    await expect(
      adapter.sendEmail({ to: 'editor@example.com', subject: 'Reset your password' }),
    ).rejects.toThrow('RESEND_API_KEY')
    expect(capturedEmails()).toEqual([])
  })
})
