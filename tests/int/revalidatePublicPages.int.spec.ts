import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { publicCollections } from '../../src/data/cachedRead'
import { revalidationHooks } from '../../src/hooks/revalidatePublicPages'
import { clearCollection, getTestPayload } from '../helpers/payload'

// Next's real revalidateTag, watched, so a test can make it throw something else.
const revalidateTag = vi.hoisted(() => vi.fn())
vi.mock('next/cache', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/cache')>()
  revalidateTag.mockImplementation(actual.revalidateTag)
  return { ...actual, revalidateTag }
})

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
  await clearCollection(payload, 'areas')
})

afterAll(async () => {
  await clearCollection(payload, 'areas')
  await payload.destroy()
})

describe('revalidating public pages', () => {
  it('runs on every collection public pages show, and no other', () => {
    const withHook = Object.values(payload.collections)
      .map(({ config }) => config)
      .filter(
        ({ hooks }) =>
          hooks.afterChange.includes(revalidationHooks.afterChange) &&
          hooks.afterDelete.includes(revalidationHooks.afterDelete),
      )
      .map(({ slug }) => slug)

    expect(withHook.sort()).toEqual([...publicCollections].sort())
    expect(withHook).not.toContain('users')
    expect(withHook).not.toContain('problem-reports')
  })

  it('clears the collection’s tag on a save and a delete, even outside a request', async () => {
    revalidateTag.mockClear()

    const area = await payload.create({
      collection: 'areas',
      data: { name: 'Henderson', slug: 'henderson' },
    })
    await payload.delete({ collection: 'areas', id: area.id })

    expect(revalidateTag.mock.calls).toEqual([
      ['areas', { expire: 0 }],
      ['areas', { expire: 0 }],
    ])
    // Outside a request Next throws, and the save goes ahead anyway.
    expect(revalidateTag.mock.results.map(({ type }) => type)).toEqual(['throw', 'throw'])
    expect(String(revalidateTag.mock.results[0]?.value)).toContain(
      'Invariant: static generation store missing',
    )
  })

  it('lets any other error through', async () => {
    revalidateTag.mockImplementationOnce(() => {
      throw new Error('Cache handler unreachable')
    })

    await expect(
      payload.create({ collection: 'areas', data: { name: 'Summerlin', slug: 'summerlin' } }),
    ).rejects.toThrow('Cache handler unreachable')
  })
})
