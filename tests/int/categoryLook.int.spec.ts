import { expect, it } from 'vitest'

import { directoryFor } from '@/components/categoryLook'

it('browses parks and libraries in Things to Do and everything else, new Categories too, in Family Resources', () => {
  expect(directoryFor('libraries')).toBe('/things-to-do')
  expect(directoryFor('healthcare')).toBe('/resources')
  expect(directoryFor('new-category')).toBe('/resources')
  expect(directoryFor(undefined)).toBe('/resources')
})
