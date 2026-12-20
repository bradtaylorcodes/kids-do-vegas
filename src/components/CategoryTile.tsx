import Image from 'next/image'

const artwork = new Map([
  ['parks-playgrounds', { icon: 'park', color: 'bg-tile-green' }],
  ['libraries', { icon: 'library', color: 'bg-tile-blue' }],
  ['museums-attractions', { icon: 'museum', color: 'bg-tile-orange' }],
  ['indoor-play', { icon: 'blocks', color: 'bg-tile-purple' }],
  ['sports-swim', { icon: 'swim', color: 'bg-tile-blue' }],
  ['music-arts', { icon: 'arts', color: 'bg-gold' }],
  ['healthcare', { icon: 'health', color: 'bg-tile-pink' }],
  ['family-assistance', { icon: 'assistance', color: 'bg-tile-green' }],
  ['childcare-education', { icon: 'education', color: 'bg-gold' }],
])

export function categoryArt(slug: string) {
  return artwork.get(slug) ?? { icon: 'sun', color: 'bg-sky' }
}

export function CategoryTile({ slug, name }: { slug: string; name: string }) {
  const { icon, color } = categoryArt(slug)
  return (
    <span
      className={`inline-flex h-full items-center gap-3 rounded-card border-2 border-ink p-3 font-display text-body leading-[1.15] font-semibold tracking-display shadow-tile sm:text-xl ${color}`}
    >
      <Image src={`/art/${icon}.svg`} width={56} height={56} className="shrink-0" alt="" />
      {name}
    </span>
  )
}
