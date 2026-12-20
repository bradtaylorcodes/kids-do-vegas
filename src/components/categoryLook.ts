import type { Directory } from './browseFilters'

type Look = { icon: string; color: string; directory: Directory }

/** How each launch Category looks and which directory it browses in, by slug. */
const categoryLook = new Map<string, Look>([
  ['parks-playgrounds', { icon: 'park', color: 'bg-tile-green', directory: '/things-to-do' }],
  ['libraries', { icon: 'library', color: 'bg-tile-blue', directory: '/things-to-do' }],
  ['museums-attractions', { icon: 'museum', color: 'bg-tile-orange', directory: '/things-to-do' }],
  ['indoor-play', { icon: 'blocks', color: 'bg-tile-purple', directory: '/things-to-do' }],
  ['sports-swim', { icon: 'swim', color: 'bg-tile-blue', directory: '/things-to-do' }],
  ['music-arts', { icon: 'arts', color: 'bg-gold', directory: '/things-to-do' }],
  ['healthcare', { icon: 'health', color: 'bg-tile-pink', directory: '/resources' }],
  ['family-assistance', { icon: 'assistance', color: 'bg-tile-green', directory: '/resources' }],
  ['childcare-education', { icon: 'education', color: 'bg-gold', directory: '/resources' }],
])

// A Category added in the admin gets the fallback tile and stays discoverable in Family Resources.
const fallback: Look = { icon: 'sun', color: 'bg-sky', directory: '/resources' }

const lookOf = (slug?: string): Look => (slug && categoryLook.get(slug)) || fallback

export function categoryArt(slug?: string) {
  const { icon, color } = lookOf(slug)
  return { icon, color }
}

export function directoryFor(slug?: string): Directory {
  return lookOf(slug).directory
}
