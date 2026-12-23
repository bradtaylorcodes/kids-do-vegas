import { getLocale, getTranslations } from 'next-intl/server'

import type { AreaSummary, CategorySummary } from '@/data/browse'
import { getPathname, Link } from '@/i18n/navigation'

import { AgePicker } from './AgePicker'
import {
  browseLink,
  defaultMatch,
  directories,
  isAreaPath,
  isCategoryPath,
  isDirectory,
  type BrowsePath,
  type Filters,
} from './browseFilters'

/** Parents in order, each followed by its children. */
function nested(categories: CategorySummary[]) {
  const isTop = (c: CategorySummary) => !categories.some((p) => p.slug === c.parent)
  return categories
    .filter(isTop)
    .flatMap((top) => [
      { ...top, child: false },
      ...categories.filter((c) => c.parent === top.slug).map((c) => ({ ...c, child: true })),
    ])
}

export async function SearchBox({
  value = '',
  path = '/search',
}: {
  value?: string
  path?: BrowsePath
}) {
  const t = await getTranslations('Browse')
  const placeholder = isDirectory(path)
    ? directories[path].search
    : path === '/events'
      ? 'searchEvents'
      : 'searchAll'
  return (
    <div className="mx-auto flex max-w-[580px] items-center gap-2 rounded-search border-2 border-ink bg-white p-1.5 pl-4 shadow-search md:pl-5">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="22"
        height="22"
        stroke="currentColor"
        fill="none"
        strokeWidth="2.2"
        className="max-xs:hidden"
      >
        <path d="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6" />
      </svg>
      <input
        type="search"
        name="q"
        className="min-h-11 min-w-0 flex-1 text-base"
        placeholder={t(placeholder)}
        aria-label={t(path === '/search' ? 'searchLabel' : placeholder)}
        defaultValue={value}
      />
      <button className="chip bg-ink text-paper">{t('search')}</button>
    </div>
  )
}

/** The filters a page offers. An Area page leaves out `areas`, and has only ages and Free. */
export async function BrowseControls({
  path,
  areas,
  categories,
  amenities = [],
  filters,
}: {
  path: BrowsePath
  areas?: AreaSummary[]
  categories?: CategorySummary[]
  amenities?: { slug: string; name: string }[]
  filters: Filters
}) {
  const t = await getTranslations('Browse')
  const categoryPath = isCategoryPath(path) ? path : null
  const areaPath = isAreaPath(path)
  const columns = areaPath
    ? 'lg:grid-cols-[18rem_auto_auto] lg:justify-start'
    : categories
      ? 'lg:grid-cols-[1.3fr_1fr_1fr_11rem_auto_auto]'
      : categoryPath
        ? 'lg:grid-cols-[1fr_1fr_11rem_auto_auto]'
        : 'lg:grid-cols-[1fr_1fr_auto_auto]'
  // The menu is wider than its trigger, so it opens towards the middle of the page.
  const menuSide = areaPath
    ? 'left-0'
    : categories
      ? 'max-lg:left-0 lg:right-0'
      : 'max-lg:right-0 lg:left-0'
  const action =
    getPathname({ locale: await getLocale(), href: browseLink(path, {}) }) +
    (path === '/' || path === '/events' ? '#events' : '#results')
  const options = (
    key: 'area' | 'category',
    items: { slug: string; name: string; child?: boolean }[],
  ) => (
    <label className="min-w-0 text-label font-heavy">
      {t(key)}
      <select name={key} className="filter-field filter-dropdown block" defaultValue={filters[key]}>
        <option value="">{key === 'area' ? t('anyArea') : t('anyCategory')}</option>
        {items.map((item) => (
          <option key={item.slug} value={item.slug}>
            {item.child ? `— ${item.name}` : item.name}
          </option>
        ))}
      </select>
    </label>
  )
  const active = [
    { label: filters.q, change: { q: '' } },
    { label: categories?.find((c) => c.slug === filters.category)?.name, change: { category: '' } },
    { label: areas?.find((a) => a.slug === filters.area)?.name, change: { area: '' } },
    ...filters.age.map((age) => ({
      label: t(age.key),
      change: { age: filters.age.filter((a) => a !== age) },
    })),
    ...filters.amenity.map((slug) => ({
      label: amenities.find((a) => a.slug === slug)?.name,
      change: { amenity: filters.amenity.filter((a) => a !== slug) },
    })),
    {
      label:
        filters.date &&
        t('onDate', {
          date: new Intl.DateTimeFormat(await getLocale(), {
            dateStyle: 'medium',
            timeZone: 'UTC',
          }).format(new Date(filters.date)),
        }),
      change: { date: '' },
    },
    { label: filters.free && t('freeOnly'), change: { free: '' } },
  ].filter((item) => item.label)
  return (
    <>
      <form key={JSON.stringify(filters)} action={action} method="get" className="space-y-5">
        {path !== '/' && !areaPath && <SearchBox path={path} value={filters.q} />}
        {categoryPath?.tab && <input type="hidden" name="tab" value={categoryPath.tab} />}
        {filters.day && <input type="hidden" name="day" value={filters.day} />}
        <div className={`grid grid-cols-2 items-end gap-3 ${columns}`}>
          {categories && options('category', nested(categories))}
          {areas && options('area', areas)}
          <AgePicker
            initial={filters.age}
            match={filters.match || defaultMatch(path)}
            menuSide={menuSide}
          />
          {(categories || categoryPath) && (
            <label
              className={`min-w-0 text-label font-heavy ${categoryPath ? 'max-lg:col-span-full' : ''}`}
            >
              {t('date')}
              <input
                type="date"
                name="date"
                defaultValue={filters.date}
                className="filter-field block"
              />
            </label>
          )}
          <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-field border-2 border-ink bg-white px-2 font-heavy has-checked:bg-gold sm:px-4">
            <input
              type="checkbox"
              className="size-4 accent-ink"
              name="free"
              value="1"
              defaultChecked={!!filters.free}
            />
            {t('freeOnly')}
          </label>
          <button
            className={`h-12 rounded-field border-2 border-ink bg-ink px-2 text-paper hover:shadow-press sm:px-4 ${areaPath ? 'max-lg:col-span-full' : ''}`}
          >
            {t('apply')}
          </button>
        </div>
        {amenities.length > 0 && (
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="mb-1 text-label font-heavy">{t('amenities')}</legend>
            {amenities.map((amenity) => (
              <label
                key={amenity.slug}
                className="chip min-h-12 cursor-pointer bg-white has-checked:bg-ink has-checked:text-paper"
              >
                <input
                  type="checkbox"
                  name="amenity"
                  value={amenity.slug}
                  defaultChecked={filters.amenity.includes(amenity.slug)}
                  className="size-4 accent-ink"
                />
                {amenity.name}
              </label>
            ))}
          </fieldset>
        )}
      </form>
      {active.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {active.map(({ label, change }) => (
            <Link
              key={JSON.stringify(change)}
              aria-label={t('remove', { label: label ?? '' })}
              href={browseLink(path, { ...filters, ...change })}
              className="chip bg-ink text-paper"
            >
              {label} ×
            </Link>
          ))}
          <Link className="inline-flex min-h-11 items-center" href={browseLink(path, {})}>
            {t('clear')}
          </Link>
        </div>
      )}
    </>
  )
}
