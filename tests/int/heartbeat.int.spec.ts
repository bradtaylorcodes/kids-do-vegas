import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let editor: TypedUser

/** What the cron-triggered runner endpoint does: queue scheduled jobs, then run them. */
const runScheduledJobs = async () => {
  await payload.jobs.handleSchedules()
  await payload.jobs.run()
}

const completedHeartbeats = () =>
  payload.find({
    collection: 'payload-jobs',
    where: { taskSlug: { equals: 'heartbeat' }, completedAt: { exists: true } },
  })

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
  await clearCollection(payload, 'users')
  await clearCollection(payload, 'payload-jobs')
  await payload.destroy()
})

beforeEach(async () => {
  await clearCollection(payload, 'payload-jobs')
})

describe('heartbeat job', () => {
  it('records a successful run every time the scheduler calls the runner', async () => {
    await runScheduledJobs()
    await runScheduledJobs()

    const runs = await completedHeartbeats()
    expect(runs.totalDocs).toBe(2)
    for (const run of runs.docs) {
      expect(run.hasError).toBe(false)
      expect(run.log?.map((entry) => entry.state)).toEqual(['succeeded'])
    }
  })

  it('lets the Editor read job runs but not change them', async () => {
    await runScheduledJobs()
    const [run] = (await completedHeartbeats()).docs

    const asEditor = { user: editor, overrideAccess: false } as const
    const seen = await payload.find({ collection: 'payload-jobs', ...asEditor })
    expect(seen.docs.map((doc) => doc.id)).toEqual([run.id])

    await expect(
      payload.update({
        collection: 'payload-jobs',
        id: run.id,
        data: { hasError: true },
        ...asEditor,
      }),
    ).rejects.toThrow()
    await expect(
      payload.delete({ collection: 'payload-jobs', id: run.id, ...asEditor }),
    ).rejects.toThrow()
  })

  it('hides job runs from visitors who are not signed in', async () => {
    await runScheduledJobs()

    await expect(
      payload.find({ collection: 'payload-jobs', overrideAccess: false }),
    ).rejects.toThrow()
  })
})
