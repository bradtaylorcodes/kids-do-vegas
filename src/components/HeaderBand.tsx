import Image from 'next/image'
import type { ReactNode } from 'react'

const sections = {
  '/resources': { mascot: 'tortoise', background: 'bg-sky' },
  '/events': { mascot: 'roadrunner', background: 'bg-gold' },
  '/areas': { mascot: 'jackrabbit', background: 'bg-tile-green' },
  '/about': { mascot: 'tortoise', background: 'bg-sky' },
  'not-found': { mascot: 'jackrabbit', background: 'bg-tile-green' },
}

export function HeaderBand({
  section,
  children,
}: {
  section: keyof typeof sections
  children: ReactNode
}) {
  const { mascot, background } = sections[section]
  return (
    <div className={`relative pt-7 pb-16 sm:pt-12.5 ${background}`}>
      <div className="wrap-site flex flex-col items-center gap-3 text-center">
        <Image
          src={`/art/${mascot}.svg`}
          alt=""
          width={120}
          height={94}
          className="object-contain"
        />
        {children}
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
        className="absolute -bottom-px left-0 h-9 w-full fill-paper"
      >
        <path d="M0 24c120 18 240 24 360 14S600 6 720 10s240 30 360 30 240-22 360-26v34H0z" />
      </svg>
    </div>
  )
}
