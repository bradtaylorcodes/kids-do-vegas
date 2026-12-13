import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { Event, ProblemReport, Resource } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let editor: TypedUser
let resource: Resource
let event: Event

const asEditor = () => ({ user: editor, overrideAccess: false })

type ReportData = Omit<ProblemReport, 'id' | 'createdAt' | 'updatedAt'>

/** Report data for Payload, whose generated types require the status even though it has a default. */
const reportData = (data: Partial<ReportData>) => data as ReportData

/** Runs SQL directly, skipping Payload's hooks and validation, like a script or a race would. */
const rawSql = (query: ReturnType<typeof sql>) =>
  (payload.db as unknown as PostgresAdapter).drizzle.execute(query)

const clearAll = async () => {
  await clearCollection(payload, 'problem-reports')
  await clearCollection(payload, 'events')
  await clearCollection(payload, 'resources')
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
    data: { name: 'Parks & Playgrounds', slug: 'parks-playgrounds' },
  })
  resource = await payload.create({
    collection: 'resources',
    data: {
      title: 'Cornerstone Park',
      slug: 'cornerstone-park',
      description: 'A park with a splash pad.',
      category: parks.id,
      ageRange: { min: 0, max: 18 },
      costTier: 'free',
      _status: 'published',
    } as Resource,
  })
  event = await payload.create({
    collection: 'events',
    data: {
      title: 'Baby Storytime',
      description: 'Songs and stories for babies.',
      ageRange: { min: 0, max: 2 },
      costTier: 'free',
      startsAt: '2026-12-03T18:00:00.000Z',
      endsAt: '2026-12-03T18:30:00.000Z',
      _status: 'published',
    } as Event,
  })
})

describe('problem reports', () => {
  it('lets the Editor create, list, open, and change the status of one', async () => {
    const created = await payload.create({
      collection: 'problem-reports',
      data: reportData({
        resource: resource.id,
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
    expect(opened.resource).toMatchObject({ id: resource.id, title: 'Cornerstone Park' })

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
        event: event.id,
        reason: 'wrong-time',
        message: 'It starts at 11, not 10.',
      }),
    })
    expect(report.event).toMatchObject({ id: event.id })
    expect(report.resource ?? null).toBeNull()
    expect(report.email ?? null).toBeNull()
  })

  it('refuses one without a Listing, reason, or message', async () => {
    await expect(
      payload.create({ collection: 'problem-reports', data: reportData({}) }),
    ).rejects.toMatchObject({
      data: {
        errors: expect.arrayContaining([
          expect.objectContaining({ path: 'resource' }),
          expect.objectContaining({ path: 'event' }),
          expect.objectContaining({ path: 'reason' }),
          expect.objectContaining({ path: 'message' }),
        ]),
      },
    })
  })

  it('refuses one linked to both a Resource and an Event', async () => {
    await expect(
      payload.create({
        collection: 'problem-reports',
        data: reportData({
          resource: resource.id,
          event: event.id,
          reason: 'other',
          message: 'Wrong.',
        }),
      }),
    ).rejects.toMatchObject({
      data: { errors: [{ path: 'resource' }, { path: 'event' }] },
    })
  })

  it('has Postgres refuse a report linked to no Listing or to both', async () => {
    await expect(
      rawSql(sql`INSERT INTO problem_reports (reason, message) VALUES ('other', 'No Listing')`),
    ).rejects.toMatchObject({ cause: { constraint: 'problem_reports_one_listing_check' } })
    await expect(
      rawSql(
        sql`INSERT INTO problem_reports (resource_id, event_id, reason, message)
            VALUES (${resource.id}, ${event.id}, 'other', 'Both')`,
      ),
    ).rejects.toMatchObject({ cause: { constraint: 'problem_reports_one_listing_check' } })
  })

  it('limits reason and status to the allowed values', async () => {
    const base = { resource: resource.id, message: 'Something is off.' }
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
          resource: resource.id,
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
        data: reportData({ resource: resource.id, reason: 'other', message, status }),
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
        resource: resource.id,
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
        data: reportData({ resource: resource.id, reason: 'other', message: 'Something is off.' }),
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
    await create({ resource: resource.id })
    const eventReport = await create({ event: event.id })

    await payload.delete({ collection: 'resources', id: resource.id, ...asEditor() })
    const { docs } = await payload.find({ collection: 'problem-reports', depth: 0 })
    expect(docs.map((doc) => doc.id)).toEqual([eventReport.id])

    await rawSql(sql`DELETE FROM events WHERE id = ${event.id}`)
    expect((await payload.count({ collection: 'problem-reports' })).totalDocs).toBe(0)
  })
})
