import { expect, it } from 'vitest'
import { inDirectory } from '@/components/browseFilters'
import { referenceCategories } from '@/seed/reference'
it('keeps the launch Directory choices and supports both', () => {
  expect(
    referenceCategories
      .filter((c) => inDirectory(c.directories, '/things-to-do'))
      .map((c) => c.slug),
  ).toEqual([
    'parks-playgrounds',
    'libraries',
    'museums-attractions',
    'indoor-play',
    'sports-swim',
    'music-arts',
  ])
  expect(inDirectory('both', '/resources')).toBe(true)
  expect(inDirectory('both', '/things-to-do')).toBe(true)
})
