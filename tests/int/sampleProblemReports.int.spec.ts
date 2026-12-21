import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { seedReference } from '../../src/seed/reference'
import { seedSample } from '../../src/seed/sample'
import { sampleProblemReports, seedSampleProblemReports } from '../../src/seed/sampleProblemReports'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload

const clearAll = async () => {
  await clearCollection(payload, 'problem-reports')
  await clearCollection(payload, 'listings')
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'areas')
  await clearCollection(payload, 'categories')
  await clearCollection(payload, 'amenities')
}

beforeAll(async () => {
  payload = await getTestPayload()
  await clearAll()
  await seedReference(payload)
  await seedSample(payload)
})

afterAll(async () => {
  await clearAll()
  await payload.destroy()
})

describe('the sample Problem Reports', () => {
  it('cover every reason and status, on Resources and Events', async () => {
    await seedSampleProblemReports(payload)

    const { docs } = await payload.find({
      collection: 'problem-reports',
      pagination: false,
      depth: 1,
    })
    expect(docs).toHaveLength(sampleProblemReports.length)
    expect([...new Set(docs.map((doc) => doc.reason))].sort()).toEqual([
      'closed',
      'other',
      'wrong-price',
      'wrong-time',
    ])
    expect([...new Set(docs.map((doc) => doc.status))].sort()).toEqual([
      'dismissed',
      'open',
      'resolved',
    ])
    expect(
      docs.some((doc) => typeof doc.listing === 'object' && doc.listing.kind === 'place'),
    ).toBe(true)
    expect(
      docs.some((doc) => typeof doc.listing === 'object' && doc.listing.kind === 'event'),
    ).toBe(true)
    expect(docs.some((doc) => doc.email)).toBe(true)
    expect(docs.some((doc) => !doc.email)).toBe(true)
  })
})
