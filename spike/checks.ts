/**
 * Throwaway (#83 spike). Indexes, then checks the #58 behaviours against local Typesense.
 *
 *   pnpm exec tsx spike/checks.ts
 */
import { filterBy, index, search } from './typesense'

const titles = (r: { hits: { document: { display_title: string } }[] }) =>
  r.hits.map((h) => h.document.display_title)
let failures = 0
function check(name: string, actual: string[], expected: (t: string[]) => boolean) {
  const ok = expected(actual)
  if (!ok) failures++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}\n      ${JSON.stringify(actual)}`)
}
const has =
  (...want: string[]) =>
  (t: string[]) =>
    want.every((w) => t.includes(w))
const lacks =
  (...not: string[]) =>
  (t: string[]) =>
    not.every((w) => !t.includes(w))
const both =
  (...tests: ((t: string[]) => boolean)[]) =>
  (t: string[]) =>
    tests.every((test) => test(t))

const months = (years: [number, number]) => ({ min: years[0] * 12, max: years[1] * 12 + 11 })

console.log('Indexed', await index())

// Parent Category includes children; child only itself.
check(
  'category=parks-playgrounds includes the child Category splash-pads',
  titles(await search('en', { directory: '/things-to-do', category: 'parks-playgrounds' })),
  has('Cornerstone Park', 'Sunset Splash Pad'),
)
check(
  'category=splash-pads shows only the child',
  titles(await search('en', { directory: '/things-to-do', category: 'splash-pads' })),
  (t) => t.join() === 'Sunset Splash Pad',
)

// Ages: all vs any. Teen Makerspace is 13-18; Discovery Children's Museum is 0-12.
check(
  'ages 2 and 15, match=all: only Listings for both',
  titles(
    await search('en', { directory: '/things-to-do', age: [months([2, 2]), months([15, 15])] }),
  ),
  both(has('Cornerstone Park'), lacks('Teen Makerspace', 'Discovery Children’s Museum')),
)
check(
  'ages 2 and 15, match=any: either is enough',
  titles(
    await search('en', {
      directory: '/things-to-do',
      age: [months([2, 2]), months([15, 15])],
      match: 'any',
    }),
  ),
  has('Teen Makerspace', 'Discovery Children’s Museum', 'Cornerstone Park'),
)

// Amenity season on the same element: splash pad open May 1 - Sep 30.
for (const [date, open] of [
  ['2027-07-04', true],
  ['2027-12-21', false],
] as const)
  check(
    `amenity=splash-pad on ${date} ${open ? 'matches' : 'does not match'} Cornerstone Park`,
    titles(await search('en', { directory: '/things-to-do', amenity: ['splash-pad'], date })),
    open ? has('Cornerstone Park') : lacks('Cornerstone Park'),
  )
check(
  'on 2027-12-21 Cornerstone Park still shows without the Amenity filter',
  titles(await search('en', { directory: '/things-to-do', date: '2027-12-21' })),
  has('Cornerstone Park'),
)

// Place seasons: New Year span (Nov 15 - Feb 15) and mid-month (Mar 15 - Oct 15).
for (const [date, want] of [
  ['2027-01-10', true],
  ['2026-12-31', true],
  ['2027-02-20', false],
  ['2027-11-10', false],
] as const)
  check(
    `ice rink (Nov 15 - Feb 15) on ${date}: ${want ? 'open' : 'closed'}`,
    titles(await search('en', { directory: '/things-to-do', date })),
    want ? has('The District Ice Rink') : lacks('The District Ice Rink'),
  )
check(
  'splash pad (Mar 15 - Oct 15) closed on Mar 3 by day ranges',
  titles(await search('en', { directory: '/things-to-do', date: '2027-03-03' })),
  lacks('Sunset Splash Pad'),
)
check(
  'by month instead, Mar 3 wrongly matches (open_months has 3)',
  titles(await search('en', { q: '*' }, { filter_by: 'open_months:=[0,3] && kind:!=event' })),
  has('Sunset Splash Pad'),
)

// Valley-wide Listings show under every Area.
for (const area of ['henderson', 'north-las-vegas'])
  check(
    `/resources area=${area} includes Valley-wide Nevada 211`,
    titles(await search('en', { directory: '/resources', area })),
    has('Nevada 211'),
  )

// Spanish, typos, stemming, synonyms, accents.
check(
  'en "libary" (typo) finds the libraries',
  titles(await search('en', { q: 'libary' })),
  has('Green Valley Library', 'Boulder City Library'),
)
check(
  'es "piscna" (typo) finds the pool',
  titles(await search('es', { q: 'piscna' })),
  has('Piscina Desert Breeze'),
)
check(
  'es "natacion" (no accent) finds Deportes y natación',
  titles(await search('es', { q: 'natacion' })),
  has('Piscina Desert Breeze'),
)
check(
  'es "bibliotecas" (plural, stemmed) finds biblioteca',
  titles(await search('es', { q: 'bibliotecas' })),
  has('Tarjetas de biblioteca y ayuda con tareas'),
)
check(
  'es "nadar" (synonym of natación/piscina)',
  titles(await search('es', { q: 'nadar' })),
  has('Piscina Desert Breeze'),
)
check(
  'es "ninos" (no tilde, typos off) finds niños',
  titles(await search('es', { q: 'ninos' }, { num_typos: '0' })),
  has('Área de chapoteo Sunset'),
)
check(
  'es "bibliotecas" with typos off still finds biblioteca (stemming)',
  titles(await search('es', { q: 'bibliotecas' }, { num_typos: '0' })),
  has('Tarjetas de biblioteca y ayuda con tareas'),
)
check(
  'es "chapoteo" finds the Amenity by name',
  titles(await search('es', { q: 'chapoteo' })),
  has('Parque Cornerstone'),
)
check(
  'en "swimming" finds pools by synonym',
  titles(await search('en', { q: 'swimming' })),
  has('Pavilion Center Pool Open Swim', 'Desert Breeze Pool'),
)

// Relevance: title matches above description-only matches.
const library = titles(await search('en', { q: 'library' }))
check('en "library": title matches rank first', library, (t) =>
  t.slice(0, 2).every((title) => title.includes('Library')),
)

// Facet counts come with every search.
const facets = await search('en', { directory: '/things-to-do' })
console.log(
  'Facet counts (categories):',
  JSON.stringify(
    facets.facet_counts[0].counts.map(
      (c: { value: string; count: number }) => `${c.value}=${c.count}`,
    ),
  ),
)
console.log(
  'Example filter_by:',
  filterBy({
    directory: '/things-to-do',
    category: 'parks-playgrounds',
    area: 'henderson',
    age: [months([2, 2]), months([15, 15])],
    amenity: ['splash-pad'],
    date: '2027-07-04',
  }),
)

console.log(failures ? `${failures} failed` : 'All checks passed')
process.exit(failures ? 1 : 0)
