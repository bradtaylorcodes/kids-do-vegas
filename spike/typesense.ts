/**
 * Throwaway (#83 spike). Indexes the sample-seed Listings from spike/export.ts into a local
 * Typesense, one collection per language, then runs the #58 behaviours as checks.
 *
 *   pnpm exec tsx spike/typesense.ts
 *
 * Not production code: no client package, no retries, no hooks.
 */
import { readFileSync } from 'node:fs'

import type { CategorySummary, EventSummary, ResourceSummary } from '../src/data/browse'

const host = process.env.TYPESENSE_URL ?? 'http://localhost:8108'
const key = process.env.TYPESENSE_API_KEY ?? 'spike'

async function ts(method: string, path: string, body?: unknown, raw = false) {
  const res = await fetch(host + path, {
    method,
    headers: { 'X-TYPESENSE-API-KEY': key, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : raw ? (body as string) : JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok && !(method === 'DELETE' && res.status === 404))
    throw new Error(`${method} ${path}: ${res.status} ${text}`)
  return raw ? text : JSON.parse(text || 'null')
}

type Locale = 'en' | 'es'
type Listing = (ResourceSummary | EventSummary) & { id?: number }
type Season = ResourceSummary['season']

// ---------------------------------------------------------------- seasons as day ranges

/**
 * Day of the year in a leap year, so Feb 29 is always 60 and Mar 1 always 61. A visitor's
 * date maps to the same number in any year; Feb 29 only matters in leap years.
 */
const dayOfYear = (month: number, day: number) =>
  Math.round((Date.UTC(2024, month - 1, day) - Date.UTC(2024, 0, 1)) / 86_400_000) + 1

/** A season as one or two `{from, to}` day ranges; one that spans New Year is split. */
function ranges(season: Season) {
  if (!season) return [{ from: 1, to: 366 }]
  const from = dayOfYear(season.startMonth, season.startDay)
  const to = dayOfYear(season.endMonth, season.endDay)
  return from <= to
    ? [{ from, to }]
    : [
        { from, to: 366 },
        { from: 1, to },
      ]
}

/** The months a season touches at all, the month alternative. 0 means year-round. */
function months(season: Season) {
  if (!season) return [0]
  const out: number[] = []
  for (let m = season.startMonth; ; m = (m % 12) + 1) {
    out.push(m)
    if (m === season.endMonth) break
  }
  return out
}

// ---------------------------------------------------------------- documents

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const dateNumber = (iso: string) => Number(iso.slice(0, 10).replaceAll('-', ''))

function document(listing: Listing, categories: CategorySummary[]) {
  const ownCategories = listing.categories.map((c) => c.slug)
  // A parent Category includes its children: index each Category with its ancestors.
  const withAncestors = new Set(ownCategories)
  for (const slug of ownCategories) {
    let parent = categories.find((c) => c.slug === slug)?.parent
    while (parent) {
      withAncestors.add(parent)
      parent = categories.find((c) => c.slug === parent)?.parent
    }
  }
  const directories = [
    ...(['both', 'outings'].includes(listing.directories ?? '') ? ['/things-to-do'] : []),
    ...(['both', 'family'].includes(listing.directories ?? '') ? ['/resources'] : []),
  ]
  const event = 'startsAt' in listing
  return {
    id: event ? `event-${listing.id}` : listing.slug,
    slug: listing.slug,
    kind: listing.kind,
    // Stored, not indexed: what the page shows.
    display_title: listing.title,
    // `locale: es` keeps accents, so searchable text is folded here and the query in `search`.
    title: fold(listing.title),
    title_sort: fold(listing.title),
    description: fold(listing.description ?? ''),
    organization: fold(listing.organization ?? ''),
    category_names: listing.categories.map((c) => fold(c.name)),
    amenity_names: listing.amenities.map((a) => fold(a.name)),
    place_names: listing.locations.flatMap((l) => [fold(l.name), fold(l.area ?? '')]),
    categories: [...withAncestors],
    directories,
    // Valley-wide Listings have no Locations and match every Area.
    areas: listing.locations.flatMap((l) => (l.areaSlug ? [l.areaSlug] : [])),
    valley_wide: listing.locations.length === 0,
    age_min: listing.ageMonths.min,
    age_max: listing.ageMonths.max,
    free: listing.free,
    // Seasons as day ranges (Places) or date numbers (Events).
    open: event ? [] : ranges(listing.season),
    event_from: event ? dateNumber(listing.startsAt) : 0,
    event_to: event ? dateNumber(listing.endsAt) : 0,
    amenities: listing.amenities.flatMap((a) =>
      ranges(a.season).map((r) => ({ slug: a.slug, ...r })),
    ),
    // The month alternative, flat: "splash-pad:6", "splash-pad:0" for year-round.
    open_months: event ? [] : months(listing.season),
    amenity_months: listing.amenities.flatMap((a) => months(a.season).map((m) => `${a.slug}:${m}`)),
  }
}

// ---------------------------------------------------------------- spike fixtures

/**
 * The sample seed has no child Category and no Listing season, so the spike adds a few on
 * top: a child of Parks & Playgrounds, a mid-month season, and one that spans New Year.
 */
function fixtures(locale: Locale, categories: CategorySummary[]): Listing[] {
  categories.push({
    slug: 'splash-pads',
    name: locale === 'es' ? 'Áreas de chapoteo' : 'Splash pads',
    parent: 'parks-playgrounds',
    directories: 'outings',
    amenities: [],
  })
  const base = {
    organization: null,
    kind: 'place' as const,
    ageRange: { min: 0, max: 18 },
    ageMonths: { min: 0, max: 227 },
    directories: 'outings' as const,
    free: true,
    priceNote: null,
    translationStatus: 'automatic' as const,
    amenities: [],
  }
  const henderson = [{ id: 900, name: 'Spike spot', area: 'Henderson', areaSlug: 'henderson' }]
  return [
    {
      ...base,
      slug: 'sunset-splash-pad',
      title: locale === 'es' ? 'Área de chapoteo Sunset' : 'Sunset Splash Pad',
      description:
        locale === 'es' ? 'Fuentes de agua para niños pequeños.' : 'Water jets for little kids.',
      categories: [{ slug: 'splash-pads', name: 'Splash pads', parent: 'parks-playgrounds' }],
      season: { startMonth: 3, startDay: 15, endMonth: 10, endDay: 15 },
      locations: henderson,
    } as unknown as Listing,
    {
      ...base,
      slug: 'district-ice-rink',
      title: locale === 'es' ? 'Pista de hielo The District' : 'The District Ice Rink',
      description: locale === 'es' ? 'Patinaje sobre hielo en invierno.' : 'Winter ice skating.',
      categories: [{ slug: 'sports-swim', name: 'Sports & Swim', parent: null }],
      season: { startMonth: 11, startDay: 15, endMonth: 2, endDay: 15 },
      locations: henderson,
    } as unknown as Listing,
    {
      ...base,
      slug: 'desert-breeze-pool',
      title: locale === 'es' ? 'Piscina Desert Breeze' : 'Desert Breeze Pool',
      description:
        locale === 'es'
          ? 'Piscinas al aire libre con clases de natación para niños.'
          : 'Outdoor pools with swimming lessons for kids.',
      categories: [{ slug: 'sports-swim', name: 'Sports & Swim', parent: null }],
      season: { startMonth: 5, startDay: 25, endMonth: 9, endDay: 7 },
      locations: [
        { id: 901, name: 'Desert Breeze', area: 'Spring Valley', areaSlug: 'spring-valley' },
      ],
    } as unknown as Listing,
  ]
}

// ---------------------------------------------------------------- schema and index

const schema = (locale: Locale) => ({
  name: `listings_${locale}`,
  enable_nested_fields: true,
  fields: [
    // Searchable text. `stem` uses Snowball in the field's locale.
    ...['title', 'description', 'organization'].map((name) => ({
      name,
      type: 'string',
      locale,
      stem: true,
    })),
    ...['category_names', 'amenity_names', 'place_names'].map((name) => ({
      name,
      type: 'string[]',
      locale,
      stem: true,
    })),
    { name: 'title_sort', type: 'string', sort: true },
    { name: 'kind', type: 'string', facet: true },
    { name: 'categories', type: 'string[]', facet: true },
    { name: 'directories', type: 'string[]', facet: true },
    { name: 'areas', type: 'string[]', facet: true },
    { name: 'valley_wide', type: 'bool' },
    { name: 'free', type: 'bool', facet: true },
    { name: 'age_min', type: 'int32' },
    { name: 'age_max', type: 'int32' },
    { name: 'open', type: 'object[]', optional: true },
    { name: 'event_from', type: 'int32' },
    { name: 'event_to', type: 'int32' },
    { name: 'amenities', type: 'object[]', optional: true },
    { name: 'amenities.slug', type: 'string[]', facet: true, optional: true },
    { name: 'open_months', type: 'int32[]' },
    { name: 'amenity_months', type: 'string[]' },
  ],
})

const synonyms: Record<Locale, string[][]> = {
  en: [
    ['swimming', 'swim', 'pool'],
    ['library', 'libraries'],
  ],
  es: [
    ['natación', 'nadar', 'piscina', 'alberca'],
    ['biblioteca', 'libros'],
  ],
}

export async function index() {
  const data = JSON.parse(readFileSync('spike/.data/listings.json', 'utf8'))
  const stats: Record<string, unknown> = {}
  for (const locale of ['en', 'es'] as const) {
    const { listings, categories } = data[locale] as {
      listings: Listing[]
      categories: CategorySummary[]
    }
    const all = [...listings, ...fixtures(locale, categories)]
    const docs = all.map((l) => document(l, categories))
    await ts('DELETE', `/collections/listings_${locale}`)
    await ts('POST', '/collections', schema(locale))
    await ts('PUT', `/synonym_sets/spike_${locale}`, {
      items: synonyms[locale].map((words, i) => ({
        id: `s${i}`,
        synonyms: words.map(fold),
        locale,
      })),
    })
    await ts('PATCH', `/collections/listings_${locale}`, { synonym_sets: [`spike_${locale}`] })
    const result = await ts(
      'POST',
      `/collections/listings_${locale}/documents/import?action=upsert`,
      docs.map((d) => JSON.stringify(d)).join('\n'),
      true,
    )
    const failed = String(result)
      .split('\n')
      .filter((line) => !line.includes('"success":true'))
    if (failed.length) throw new Error(failed.join('\n'))
    stats[locale] = docs.length
  }
  return stats
}

// ---------------------------------------------------------------- search, as searchDirectory would

type Filters = {
  q?: string
  category?: string
  area?: string
  age?: { min: number; max: number }[]
  match?: 'all' | 'any'
  amenity?: string[]
  date?: string
  free?: boolean
  directory?: '/things-to-do' | '/resources'
}

export function filterBy(f: Filters) {
  const parts: string[] = []
  if (f.directory) parts.push(`directories:=\`${f.directory}\``)
  if (f.category) parts.push(`categories:=${f.category}`)
  if (f.area) parts.push(`(areas:=${f.area} || valley_wide:=true)`)
  if (f.free) parts.push('free:=true')
  if (f.age?.length) {
    const fits = f.age.map(({ min, max }) => `(age_min:<=${max} && age_max:>=${min})`)
    parts.push(`(${fits.join(f.match === 'any' ? ' || ' : ' && ')})`)
  }
  if (f.date) {
    const [, m, d] = f.date.split('-').map(Number)
    const day = dayOfYear(m, d)
    const n = dateNumber(f.date)
    parts.push(
      `((kind:=event && event_from:<=${n} && event_to:>=${n}) || ` +
        `(kind:!=event && open.{from:<=${day} && to:>=${day}}))`,
    )
    // An Amenity counts only on a day it's open: slug and season on the same element.
    for (const a of f.amenity ?? [])
      parts.push(`amenities.{slug:=${a} && from:<=${day} && to:>=${day}}`)
  } else {
    for (const a of f.amenity ?? []) parts.push(`amenities.slug:=${a}`)
  }
  return parts.join(' && ')
}

export async function search(locale: Locale, f: Filters, extra: Record<string, string> = {}) {
  const params = new URLSearchParams({
    q: f.q ? fold(f.q) : '*',
    query_by: 'title,category_names,amenity_names,description,organization,place_names',
    query_by_weights: '6,4,3,2,1,1',
    sort_by: f.q ? '_text_match:desc,title_sort:asc' : 'title_sort:asc',
    filter_by: filterBy(f),
    per_page: '24',
    facet_by: 'categories,areas,amenities.slug',
    ...extra,
  })
  return ts('GET', `/collections/listings_${locale}/documents/search?${params}`)
}
