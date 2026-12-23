import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { capturedEmails, clearCapturedEmails } from '../../src/email'
import { reportToken, submitProblemReport } from '../../src/problemReports'
import type { Listing, ProblemReport } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let editor: TypedUser
let resource: Listing
let event: Listing

const asEditor = () => ({ user: editor, overrideAccess: false })

type ReportData = Omit<ProblemReport, 'id' | 'createdAt' | 'updatedAt'>

/** Report data for Payload, whose generated types require the status even though it has a default. */
const reportData = (data: Partial<ReportData>) => data as ReportData

/** Runs SQL directly, skipping Payload's hooks and validation, like a script or a race would. */
const rawSql = (query: ReturnType<typeof sql>) =>
  (payload.db as unknown as PostgresAdapter).drizzle.execute(query)

const clearAll = async () => {
  await clearCollection(payload, 'problem-reports')
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'categories')
}

beforeAll(async () => {
  payload = await getTestPayload()
  await clearCollection(payload, 'users')
  const user = await payload.create({
    collection: 'users',
    data: { email: 'editor@example.com', password: 'correct-horse-battery', role: 'editor' },
  })
  editor = { ...user, collection: 'users' }
})

afterAll(async () => {
  await clearAll()
  await clearCollection(payload, 'users')
  await payload.destroy()
})

beforeEach(async () => {
  await clearAll()
  const parks = await payload.create({
    collection: 'categories',
    data: { directories: 'outings', name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
  })
  resource = await payload.create({
    collection: 'listings',
    data: {
      title: 'Cornerstone Park',
      slug: 'cornerstone-park',
      description: 'A park with a splash pad.',
      kind: 'service',
      categories: [parks.id],
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      _status: 'published',
    } as Listing,
  })
  event = await payload.create({
    collection: 'listings',
    data: {
      kind: 'event',
      title: 'Baby Storytime',
      description: 'Songs and stories for babies.',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      _status: 'published',
    } as Listing,
  })
})

describe('problem reports', () => {
  it('lets the Editor create, list, open, and change the status of one', async () => {
    const created = await payload.create({
      collection: 'problem-reports',
      data: reportData({
        listing: resource.id,
        reason: 'closed',
        message: 'The splash pad is closed for repairs.',
        email: 'parent@example.com',
      }),
      ...asEditor(),
    })
    expect(created).toMatchObject({
      reason: 'closed',
      message: 'The splash pad is closed for repairs.',
      email: 'parent@example.com',
      status: 'open',
    })
    expect(new Date(created.createdAt).getTime()).toBeLessThanOrEqual(Date.now())

    const list = await payload.find({ collection: 'problem-reports', depth: 0, ...asEditor() })
    expect(list.docs.map((doc) => doc.id)).toEqual([created.id])

    const opened = await payload.findByID({
      collection: 'problem-reports',
      id: created.id,
      ...asEditor(),
    })
    expect(opened.listing).toMatchObject({ id: resource.id, title: 'Cornerstone Park' })

    for (const status of ['resolved', 'dismissed', 'open'] as const) {
      const updated = await payload.update({
        collection: 'problem-reports',
        id: created.id,
        data: { status },
        ...asEditor(),
      })
      expect(updated.status).toBe(status)
    }
  })

  it('can link to an Event instead of a Resource', async () => {
    const report = await payload.create({
      collection: 'problem-reports',
      data: reportData({
        listing: event.id,
        reason: 'wrong-time',
        message: 'It starts at 11, not 10.',
      }),
    })
    expect(report.listing).toMatchObject({ id: event.id })

    expect(report.email ?? null).toBeNull()
  })

  it('refuses one without a Listing, reason, or message', async () => {
    await expect(
      payload.create({ collection: 'problem-reports', data: reportData({}) }),
    ).rejects.toMatchObject({
      data: {
        errors: expect.arrayContaining([
          expect.objectContaining({ path: 'listing' }),

          expect.objectContaining({ path: 'reason' }),
          expect.objectContaining({ path: 'message' }),
        ]),
      },
    })
  })

  it('has Postgres refuse a report linked to no Listing', async () => {
    await expect(
      rawSql(sql`INSERT INTO problem_reports (reason,message) VALUES ('other','Missing')`),
    ).rejects.toMatchObject({ cause: { code: '23502' } })
  })

  it('limits reason and status to the allowed values', async () => {
    const base = { listing: resource.id, message: 'Something is off.' }
    for (const reason of ['closed', 'wrong-time', 'wrong-price', 'other'] as const) {
      const report = await payload.create({
        collection: 'problem-reports',
        data: reportData({ ...base, reason }),
      })
      expect(report.reason).toBe(reason)
    }
    await expect(
      payload.create({
        collection: 'problem-reports',
        data: { ...base, reason: 'spam' } as unknown as ReportData,
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'reason' }] } })
    await expect(
      payload.create({
        collection: 'problem-reports',
        data: { ...base, reason: 'other', status: 'pending' } as unknown as ReportData,
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'status' }] } })
  })

  it('refuses an email that is not an email address', async () => {
    await expect(
      payload.create({
        collection: 'problem-reports',
        data: reportData({
          listing: resource.id,
          reason: 'other',
          message: 'Something is off.',
          email: 'not-an-email',
        }),
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'email' }] } })
  })

  it('lists open reports first, newest first', async () => {
    const create = (message: string, status: ReportData['status']) =>
      payload.create({
        collection: 'problem-reports',
        data: reportData({ listing: resource.id, reason: 'other', message, status }),
      })
    await create('old open', 'open')
    await create('resolved', 'resolved')
    await create('new open', 'open')
    await create('dismissed', 'dismissed')

    const { docs } = await payload.find({ collection: 'problem-reports', ...asEditor() })
    expect(docs.map((doc) => doc.message)).toEqual([
      'new open',
      'old open',
      'resolved',
      'dismissed',
    ])
  })

  it('is hidden from visitors, since a report can hold an email', async () => {
    await payload.create({
      collection: 'problem-reports',
      data: reportData({
        listing: resource.id,
        reason: 'other',
        message: 'Something is off.',
        email: 'parent@example.com',
      }),
    })
    await expect(
      payload.find({ collection: 'problem-reports', overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'problem-reports',
        data: reportData({ listing: resource.id, reason: 'other', message: 'Something is off.' }),
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('goes with its Listing when the Listing is deleted, on any write path', async () => {
    const create = (listing: Partial<ReportData>) =>
      payload.create({
        collection: 'problem-reports',
        data: reportData({ ...listing, reason: 'closed', message: 'Closed for good.' }),
      })
    await create({ listing: resource.id })
    const eventReport = await create({ listing: event.id })

    await payload.delete({ collection: 'listings', id: resource.id, ...asEditor() })
    const { docs } = await payload.find({ collection: 'problem-reports', depth: 0 })
    expect(docs.map((doc) => doc.id)).toEqual([eventReport.id])

    await rawSql(sql`DELETE FROM listings WHERE id = ${event.id}`)
    expect((await payload.count({ collection: 'problem-reports' })).totalDocs).toBe(0)
  })
})

describe('public problem reports', () => {
  beforeEach(clearCapturedEmails)

  function validForm() {
    const form = new FormData()
    form.set('token', reportToken(resource.id, Date.now() - 5000))
    form.set('reason', 'wrong-time')
    form.set('message', ' Opens at noon. ')
    form.set('email', 'parent@example.com')
    return form
  }

  it('opens the report and emails the Editor both links and the report details', async () => {
    expect(await submitProblemReport(payload, resource.id, validForm())).toBe('sent')
    const { docs } = await payload.find({ collection: 'problem-reports', depth: 0 })
    expect(docs).toMatchObject([
      {
        listing: resource.id,
        status: 'open',
        reason: 'wrong-time',
        message: 'Opens at noon.',
        email: 'parent@example.com',
      },
    ])
    expect(capturedEmails()).toMatchObject([{ to: editor.email }])
    for (const part of [
      resource.title,
      'Wrong time',
      'Opens at noon.',
      'parent@example.com',
      '/services/cornerstone-park',
      `/admin/collections/problem-reports/${docs[0].id}`,
    ])
      expect(capturedEmails()[0].text).toContain(part)
  })

  it('does not accept reports after a Listing is unpublished', async () => {
    const form = validForm()
    await payload.update({ collection: 'listings', id: resource.id, data: { _status: 'draft' } })
    expect(await submitProblemReport(payload, resource.id, form)).toBe('unavailable')
    expect((await payload.count({ collection: 'problem-reports' })).totalDocs).toBe(0)
    expect(capturedEmails()).toEqual([])
  })

  it.each(['honeypot', 'fast', 'tampered', 'different listing'])(
    'silently drops %s submissions',
    async (kind) => {
      const form = validForm()
      if (kind === 'honeypot') form.set('company', 'bot')
      if (kind === 'fast') form.set('token', reportToken(resource.id))
      if (kind === 'tampered') form.set('token', '1' + form.get('token'))
      if (kind === 'different listing') form.set('token', reportToken(event.id, Date.now() - 5000))
      expect(await submitProblemReport(payload, resource.id, form)).toBe('sent')
      expect((await payload.count({ collection: 'problem-reports' })).totalDocs).toBe(0)
      expect(capturedEmails()).toEqual([])
    },
  )

  it.each([
    ['reason', 'wrong', 'invalidReason'],
    ['message', '  ', 'missingMessage'],
    ['email', 'bad', 'invalidEmail'],
  ])('rejects an invalid %s', async (field, value, error) => {
    const form = validForm()
    form.set(field, value)
    expect(await submitProblemReport(payload, resource.id, form)).toMatchObject({ error })
    expect((await payload.count({ collection: 'problem-reports' })).totalDocs).toBe(0)
    expect(capturedEmails()).toEqual([])
  })
})
