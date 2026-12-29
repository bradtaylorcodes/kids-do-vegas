import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import type { AreaSummary, CategorySummary } from '@/data/browse'
import { inDirectory, type Directory } from '@/data/directories'
import type { Filters } from '@/data/listingSearch'
import { Link } from '@/i18n/navigation'

import { CategoryTile } from './CategoryTile'
import { directoryLook } from './directoryLook'

export function Pin() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="19"
      height="19"
      stroke="currentColor"
      fill="none"
      strokeWidth="2.2"
    >
      <path d="M12 22S4 15 4 10a8 8 0 0 1 16 0q0 5-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0" />
    </svg>
  )
}

export function topCategories(categories: CategorySummary[], path: Directory) {
  return categories.filter(
    // Parents stand for their children, unless the parent is in the other Directory.
    (c) =>
      inDirectory(c.directories, path) &&
      !categories.some((p) => p.slug === c.parent && inDirectory(p.directories, path)),
  )
}

export async function CategoryBand({
  path,
  categories,
  filters,
}: {
  path: Directory
  categories: CategorySummary[]
  filters: Filters
}) {
  const t = await getTranslations('Browse')
  const { title, band, mascot } = directoryLook[path]
  const visibleCategories = topCategories(categories, path)
  return (
    <section className={`relative py-16 ${band}`}>
      <div className="wrap-site">
        <div className="mb-5 flex items-center gap-3">
          <Image
            src={mascot.src}
            width={94}
            height={mascot.height}
            alt=""
            className="h-auto w-18 sm:w-23.5"
          />
          <h1>{t(title)}</h1>
        </div>
        <div
          className={`grid grid-cols-2 gap-2.5 sm:gap-3.5 ${visibleCategories.length === 4 ? 'xl:grid-cols-4' : 'sm:grid-cols-3'}`}
        >
          {visibleCategories.map((category) => (
            <Link
              key={category.slug}
              href={{ pathname: '/categories/[slug]', params: { slug: category.slug } }}
              aria-current={filters.category === category.slug ? 'true' : undefined}
              className="rounded-card no-underline hover:shadow-press aria-current:ring-4 aria-current:ring-ink aria-current:ring-offset-2 max-sm:last:odd:col-span-full [&>span]:w-full max-lg:[&>span]:flex-col max-lg:[&>span]:gap-1 max-lg:[&>span]:text-center max-sm:[&>span]:px-1"
            >
              <CategoryTile {...category} />
            </Link>
          ))}
        </div>
      </div>
      <Wave />
    </section>
  )
}

function Wave() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 48"
      preserveAspectRatio="none"
      className="absolute -bottom-px left-0 h-9 w-full fill-paper"
    >
      <path d="M0 24c120 18 240 24 360 14S600 6 720 10s240 30 360 30 240-22 360-26v34H0z" />
    </svg>
  )
}

export function AreaChips({
  areas,
  pins = false,
  children,
}: {
  areas: AreaSummary[]
  pins?: boolean
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {areas.map((area) => (
        <Link
          key={area.slug}
          className="chip bg-gold"
          href={{ pathname: '/areas/[slug]', params: { slug: area.slug } }}
        >
          {pins && <Pin />}
          {area.name}
        </Link>
      ))}
      {children}
    </div>
  )
}

export async function AreaLinks({ areas }: { areas: AreaSummary[] }) {
  const t = await getTranslations('Browse')
  return (
    <section className="pt-8 sm:pt-10">
      <div className="wrap-site">
        <div className="mb-5 flex items-center justify-center gap-3">
          <Image src="/art/jackrabbit.svg" width={64} height={69} alt="" className="w-12 sm:w-16" />
          <h2>{t('explore')}</h2>
        </div>
        <AreaChips areas={areas} pins />
      </div>
      <picture>
        <source
          type="image/avif"
          sizes="100vw"
          srcSet={[960, 1440, 1920, 2880, 4320]
            .map((width) => `/art/area-skyline-${width}.avif ${width}w`)
            .join(', ')}
        />
        <Image
          src="/art/area-skyline.webp"
          width={2172}
          height={724}
          sizes="100vw"
          alt=""
          className="mt-6 h-auto w-full [mask-image:linear-gradient(transparent,black_5%,black_95%,transparent)]"
        />
      </picture>
    </section>
  )
}
