import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { seedReference } from '../../src/seed/reference'
import { sampleLocations, sampleOrganizations, seedSample } from '../../src/seed/sample'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
})

afterAll(async () => {
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await payload.destroy()
})

beforeEach(async () => {
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'areas')
  await clearCollection(payload, 'categories')
  await seedReference(payload)
})

describe('the sample seed', () => {
  it('loads Organizations, with Spanish descriptions where given', async () => {
    await seedSample(payload)

    const spanish = await payload.find({
      collection: 'organizations',
      pagination: false,
      locale: 'es',
      fallbackLocale: false,
    })
    expect(spanish.docs.map((doc) => doc.name).sort()).toEqual(
      sampleOrganizations.map((org) => org.name).sort(),
    )
    const library = spanish.docs.find((doc) => doc.name.startsWith('Las Vegas-Clark County'))
    expect(library?.description).toMatch(/Bibliotecas/)
  })

  it('loads Locations across several Areas, each with a Directions link', async () => {
    await seedSample(payload)

    const { docs } = await payload.find({ collection: 'locations', pagination: false, depth: 1 })
    expect(docs).toHaveLength(sampleLocations.length)
    const areaSlugs = new Set(
      docs.map((doc) => (typeof doc.area === 'object' ? doc.area.slug : undefined)),
    )
    expect(areaSlugs.size).toBeGreaterThanOrEqual(3)
    expect([...areaSlugs].sort()).toEqual([...new Set(sampleLocations.map((l) => l.area))].sort())
    for (const doc of docs) {
      expect(doc.directions).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/)
    }
  })
})
