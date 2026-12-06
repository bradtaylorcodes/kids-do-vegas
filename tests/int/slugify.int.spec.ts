import { describe, expect, it } from 'vitest'

import { slugify } from '../../src/fields/slug'

describe('slugify', () => {
  it.each([
    ['Henderson', 'henderson'],
    ['Downtown/Central', 'downtown-central'],
    ['Parks & Playgrounds', 'parks-playgrounds'],
    ['  North Las Vegas  ', 'north-las-vegas'],
    ['Niños & Familias', 'ninos-familias'],
    ["Kids' Corner!", 'kids-corner'],
  ])('turns %j into %j', (name, slug) => {
    expect(slugify(name)).toBe(slug)
  })
})
