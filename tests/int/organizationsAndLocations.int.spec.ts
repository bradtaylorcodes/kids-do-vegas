import type { Payload, TypedUser } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { directionsUrl } from '../../src/collections/Locations'
import type { Area } from '../../src/payload-types'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload
let editor: TypedUser
let henderson: Area

const asEditor = () => ({ user: editor, overrideAccess: false })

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
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'users')
  await payload.destroy()
})

beforeEach(async () => {
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'organizations')
  await clearCollection(payload, 'areas')
  henderson = await payload.create({
    collection: 'areas',
    data: { name: 'Henderson', slug: 'henderson' },
  })
})

describe('organizations', () => {
  it('lets the Editor create, edit, list, and delete one', async () => {
    const created = await payload.create({
      collection: 'organizations',
      data: {
        name: 'Three Square',
        website: 'https://www.threesquare.org',
        phone: '702-555-0103',
        description: 'Food bank',
      },
      ...asEditor(),
    })
    expect(created).toMatchObject({
      name: 'Three Square',
      website: 'https://www.threesquare.org',
      phone: '702-555-0103',
    })

    const updated = await payload.update({
      collection: 'organizations',
      id: created.id,
      data: { name: 'Three Square Food Bank' },
      ...asEditor(),
    })
    expect(updated.name).toBe('Three Square Food Bank')

    const list = await payload.find({ collection: 'organizations', ...asEditor() })
    expect(list.docs.map((doc) => doc.name)).toEqual(['Three Square Food Bank'])

    await payload.delete({ collection: 'organizations', id: created.id, ...asEditor() })
    expect((await payload.count({ collection: 'organizations' })).totalDocs).toBe(0)
  })

  it('refuses one without a name', async () => {
    await expect(
      payload.create({
        collection: 'organizations',
        data: { website: 'https://example.org' } as unknown as { name: string },
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'name' }] } })
  })

  it.each(['threesquare.org', 'ftp://example.org', 'not a url'])(
    'refuses a website that is not a full web address: %s',
    async (website) => {
      await expect(
        payload.create({ collection: 'organizations', data: { name: 'Three Square', website } }),
      ).rejects.toMatchObject({ data: { errors: [{ path: 'website' }] } })
    },
  )

  it('translates the description into Spanish but not the name', async () => {
    const created = await payload.create({
      collection: 'organizations',
      data: { name: 'Three Square', description: 'A food bank.' },
      locale: 'en',
    })
    await payload.update({
      collection: 'organizations',
      id: created.id,
      data: { name: 'Three Square Food Bank', description: 'Un banco de alimentos.' },
      locale: 'es',
    })

    const english = await payload.findByID({
      collection: 'organizations',
      id: created.id,
      locale: 'en',
    })
    const spanish = await payload.findByID({
      collection: 'organizations',
      id: created.id,
      locale: 'es',
    })
    expect(english).toMatchObject({ name: 'Three Square Food Bank', description: 'A food bank.' })
    expect(spanish).toMatchObject({
      name: 'Three Square Food Bank',
      description: 'Un banco de alimentos.',
    })
  })

  it('lets visitors read but not change them', async () => {
    const created = await payload.create({
      collection: 'organizations',
      data: { name: 'Three Square' },
    })

    const list = await payload.find({ collection: 'organizations', overrideAccess: false })
    expect(list.docs.map((doc) => doc.name)).toEqual(['Three Square'])
    await expect(
      payload.create({
        collection: 'organizations',
        data: { name: 'Nope' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({
        collection: 'organizations',
        id: created.id,
        data: { name: 'Nope' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.delete({ collection: 'organizations', id: created.id, overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
  })
})

describe('locations', () => {
  const library = () => ({
    name: 'Green Valley Library',
    address: '2797 N Green Valley Pkwy, Henderson, NV 89014',
    area: henderson.id,
  })

  it('lets the Editor create, edit, list, and delete one', async () => {
    const created = await payload.create({
      collection: 'locations',
      data: library(),
      ...asEditor(),
    })

    const updated = await payload.update({
      collection: 'locations',
      id: created.id,
      data: { name: 'Green Valley Branch' },
      ...asEditor(),
    })
    expect(updated.name).toBe('Green Valley Branch')

    const list = await payload.find({ collection: 'locations', ...asEditor() })
    expect(list.docs.map((doc) => doc.name)).toEqual(['Green Valley Branch'])

    await payload.delete({ collection: 'locations', id: created.id, ...asEditor() })
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(0)
  })

  it('refuses one without an Area', async () => {
    const { area: _area, ...withoutArea } = library()

    await expect(
      payload.create({ collection: 'locations', data: withoutArea as ReturnType<typeof library> }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'area' }] } })
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(0)
  })

  it.each(['', '   '])('refuses one without a street address: %j', async (address) => {
    await expect(
      payload.create({ collection: 'locations', data: { ...library(), address } }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'address' }] } })
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(0)
  })

  it('refuses to remove the Area or the address in an update', async () => {
    const created = await payload.create({ collection: 'locations', data: library() })

    await expect(
      payload.update({
        collection: 'locations',
        id: created.id,
        data: { area: null } as unknown as { area: number },
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'area' }] } })
    await expect(
      payload.update({ collection: 'locations', id: created.id, data: { address: '' } }),
    ).rejects.toMatchObject({ data: { errors: [{ path: 'address' }] } })
  })

  it('has a Directions link derived from its address', async () => {
    const created = await payload.create({ collection: 'locations', data: library() })
    expect(created.directions).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=2797%20N%20Green%20Valley%20Pkwy%2C%20Henderson%2C%20NV%2089014',
    )

    const moved = await payload.update({
      collection: 'locations',
      id: created.id,
      data: { address: '  280 S Green Valley Pkwy, Henderson, NV 89012 ' },
    })
    expect(moved.address).toBe('280 S Green Valley Pkwy, Henderson, NV 89012')
    expect(moved.directions).toBe(directionsUrl('280 S Green Valley Pkwy, Henderson, NV 89012'))

    const found = await payload.findByID({ collection: 'locations', id: created.id })
    expect(found.directions).toBe(moved.directions)
  })

  it('has a Directions link even when a query selects only that field', async () => {
    const created = await payload.create({ collection: 'locations', data: library() })

    const found = await payload.findByID({
      collection: 'locations',
      id: created.id,
      select: { directions: true },
    })
    expect(found.directions).toBe(directionsUrl(library().address))
  })

  it('does not store a Directions link given by a write', async () => {
    const created = await payload.create({
      collection: 'locations',
      data: { ...library(), directions: 'https://example.com/elsewhere' },
    })

    const found = await payload.findByID({ collection: 'locations', id: created.id })
    expect(found.directions).toBe(directionsUrl(library().address))
  })

  it('lets visitors read but not change them', async () => {
    const created = await payload.create({ collection: 'locations', data: library() })

    const list = await payload.find({ collection: 'locations', overrideAccess: false })
    expect(list.docs.map((doc) => doc.name)).toEqual(['Green Valley Library'])
    await expect(
      payload.create({ collection: 'locations', data: library(), overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({
        collection: 'locations',
        id: created.id,
        data: { name: 'Nope' },
        overrideAccess: false,
      }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.delete({ collection: 'locations', id: created.id, overrideAccess: false }),
    ).rejects.toThrow(/not allowed/i)
  })

  it('keeps an Area that a Location is in from being deleted', async () => {
    await payload.create({ collection: 'locations', data: library() })

    await expect(
      payload.delete({ collection: 'areas', id: henderson.id, ...asEditor() }),
    ).rejects.toThrow(/Location/)
    expect((await payload.count({ collection: 'areas' })).totalDocs).toBe(1)
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(1)
  })
})
