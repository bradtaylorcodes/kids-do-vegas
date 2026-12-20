import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { CategoryTile } from '@/components/CategoryTile'

it('chooses art by slug and keeps the localized name even without custom art', () => {
  const tile = (slug: string, name: string) =>
    renderToStaticMarkup(createElement(CategoryTile, { slug, name }))
  expect(tile('libraries', 'Bibliotecas')).toContain('/art/library.svg')
  const fallback = tile('new-category', 'Nueva categoría')
  expect(fallback).toContain('/art/sun.svg')
  expect(fallback).toContain('Nueva categoría')
})
