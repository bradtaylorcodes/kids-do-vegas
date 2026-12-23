import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'

import { getCategoryDescriptions, type AreaSummary, type CategorySummary } from '@/data/browse'
import { Link } from '@/i18n/navigation'

import { CategoryTile } from './CategoryTile'
import { inDirectory, directories, type Directory, type Filters } from './browseFilters'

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

export async function CategoryBand({
  path,
  categories,
  filters,
}: {
  path: Directory
  categories: CategorySummary[]
  filters?: Filters
}) {
  const t = await getTranslations('Browse')
  const { title, filteredTitle, all, band, mascot } = directories[path]
  const visibleCategories = categories.filter(
    // Parents stand for their children, unless the parent is in the other Directory.
    (c) =>
      inDirectory(c.directories, path) &&
      !categories.some((p) => p.slug === c.parent && inDirectory(p.directories, path)),
  )
  const intro = await getTranslations('CategoryPage')
  const descriptions = filters ? [] : await getCategoryDescriptions(await getLocale())
  const Heading = filters ? 'h1' : 'h2'
  return (
    <section className={`relative py-16 ${band}`}>
      {!filters && <Wave top />}
      <div className="wrap-site">
        <div className="mb-5 flex items-center gap-3">
          <Image
            src={mascot.src}
            width={94}
            height={mascot.height}
            alt=""
            className="h-auto w-18 sm:w-23.5"
          />
          <Heading>{t(filters ? filteredTitle : title)}</Heading>
        </div>
        <div
          className={`grid grid-cols-2 gap-2.5 sm:gap-3.5 ${visibleCategories.length === 4 ? 'xl:grid-cols-4' : 'sm:grid-cols-3'}`}
        >
          {visibleCategories.map((category) => (
            <Link
              key={category.slug}
              href={{ pathname: '/categories/[slug]', params: { slug: category.slug } }}
              aria-current={filters?.category === category.slug ? 'true' : undefined}
              className="rounded-card no-underline hover:shadow-press aria-current:ring-4 aria-current:ring-ink aria-current:ring-offset-2 max-sm:last:odd:col-span-full [&>span]:w-full max-lg:[&>span]:flex-col max-lg:[&>span]:gap-1 max-lg:[&>span]:text-center max-sm:[&>span]:px-1"
            >
              <CategoryTile
                {...category}
                tagline={
                  filters
                    ? undefined
                    : descriptions.find((c) => c.slug === category.slug)?.description ||
                      intro('intro', { name: category.name })
                }
              />
            </Link>
          ))}
        </div>
        {!filters && (
          <div className="mt-6 text-center">
            <Link className="chip bg-white" href={path}>
              {t(all)} →
            </Link>
          </div>
        )}
      </div>
      <Wave />
    </section>
  )
}

function Wave({ top = false }: { top?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 48"
      preserveAspectRatio="none"
      className={`absolute left-0 h-9 w-full fill-paper ${top ? '-top-px rotate-180' : '-bottom-px'}`}
    >
      <path d="M0 24c120 18 240 24 360 14S600 6 720 10s240 30 360 30 240-22 360-26v34H0z" />
    </svg>
  )
}

export async function AreaLinks({ areas, allLabel }: { areas: AreaSummary[]; allLabel?: string }) {
  const t = await getTranslations('Browse')
  return (
    <section className="pt-8 sm:pt-10">
      <div className="wrap-site">
        <div className="mb-5 flex items-center justify-center gap-3">
          <Image src="/art/jackrabbit.svg" width={64} height={69} alt="" className="w-12 sm:w-16" />
          <h2>{t('explore')}</h2>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {areas.map((area) => (
            <Link
              key={area.slug}
              className="chip bg-gold"
              href={{ pathname: '/areas/[slug]', params: { slug: area.slug } }}
            >
              <Pin />
              {area.name}
            </Link>
          ))}
          {allLabel && (
            <Link className="chip bg-white" href="/areas">
              {allLabel} →
            </Link>
          )}
        </div>
      </div>
      <Image
        src="/art/area-skyline.webp"
        width={2172}
        height={724}
        sizes="100vw"
        alt=""
        className="mx-auto mt-6 h-auto w-full max-w-[2172px] [mask-image:linear-gradient(transparent,black_5%,black_95%,transparent)]"
      />
    </section>
  )
}
