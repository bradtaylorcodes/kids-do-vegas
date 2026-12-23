import Image from 'next/image'

import { categoryArt } from './categoryLook'

export function CategoryTile({
  slug,
  name,
  tagline,
}: {
  slug: string
  name: string
  tagline?: string
}) {
  const { icon, color } = categoryArt(slug)
  return (
    <span
      className={`inline-flex h-full items-center gap-3 rounded-card border-2 border-ink p-3 font-display text-body leading-[1.15] font-semibold tracking-display shadow-tile sm:text-xl ${color}`}
    >
      <Image src={`/art/${icon}.svg`} width={56} height={56} className="shrink-0" alt="" />
      <span className="min-w-0 wrap-anywhere">
        {name}
        {tagline && (
          <span className="mt-1 block font-body text-label leading-snug font-normal tracking-normal">
            {tagline}
          </span>
        )}
      </span>
    </span>
  )
}
