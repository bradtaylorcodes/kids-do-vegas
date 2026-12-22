type Look = { icon: string; color: string }

/** How each launch Category looks, by slug. */
const categoryLook = new Map<string, Look>([
  ['parks-playgrounds', { icon: 'park', color: 'bg-tile-green' }],
  ['libraries', { icon: 'library', color: 'bg-tile-blue' }],
  ['museums-attractions', { icon: 'museum', color: 'bg-tile-orange' }],
  ['indoor-play', { icon: 'blocks', color: 'bg-tile-purple' }],
  ['sports-swim', { icon: 'swim', color: 'bg-tile-blue' }],
  ['music-arts', { icon: 'arts', color: 'bg-gold' }],
  ['healthcare', { icon: 'health', color: 'bg-tile-pink' }],
  ['family-assistance', { icon: 'assistance', color: 'bg-tile-green' }],
  ['childcare', { icon: 'childcare', color: 'bg-tile-blue' }],
  ['education', { icon: 'education', color: 'bg-gold' }],
])

// A Category added in the admin gets the fallback tile.
const fallback: Look = { icon: 'sun', color: 'bg-sky' }

const lookOf = (slug?: string): Look => (slug && categoryLook.get(slug)) || fallback

export function categoryArt(slug?: string) {
  const { icon, color } = lookOf(slug)
  return { icon, color }
}
