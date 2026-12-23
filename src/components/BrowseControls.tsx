import { getLocale, getTranslations } from 'next-intl/server'

import type { AreaSummary, CategorySummary } from '@/data/browse'
import { getPathname, Link } from '@/i18n/navigation'

import { AgePicker } from './AgePicker'
import {
  ageLabel,
  browseLink,
  defaultMatch,
  directories,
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

export async function BrowseControls({
  path,
  areas,
  categories,
  amenities = [],
  filters,
}: {
  path: BrowsePath
  areas: AreaSummary[]
  categories?: CategorySummary[]
  amenities?: { slug: string; name: string }[]
  filters: Filters
}) {
  const t = await getTranslations('Browse')
  const category = typeof path === 'object' ? path : null
  const action =
    getPathname({ locale: await getLocale(), href: browseLink(path, {}) }) +
    (path === '/' || path === '/events' ? '#events' : '#results')
  const options = (
    key: 'area' | 'category',
    items: { slug: string; name: string; child?: boolean }[],
  ) => (
    <label className="min-w-0 text-label font-heavy">
      {t(key)}
      <select
        name={key}
        className="mt-1 block min-h-12 w-full rounded-field border-2 border-ink bg-white px-2 text-base"
        defaultValue={filters[key]}
      >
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
    { label: areas.find((a) => a.slug === filters.area)?.name, change: { area: '' } },
    ...filters.age.map((age) => ({
      label: ageLabel(t, age),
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
        {path !== '/' && <SearchBox path={path} value={filters.q} />}
        {category?.tab && <input type="hidden" name="tab" value={category.tab} />}
        {filters.day && <input type="hidden" name="day" value={filters.day} />}
        <div
          className={`grid grid-cols-2 items-end gap-3 ${categories ? 'lg:grid-cols-[1.3fr_1fr_1fr_auto_auto]' : 'md:grid-cols-[1fr_1fr_auto_auto]'}`}
        >
          {categories && options('category', nested(categories))}
          {options('area', areas)}
          <AgePicker
            initial={filters.age}
            match={filters.match || defaultMatch(path)}
            directory={!!categories}
          />
          <label className="chip min-h-12 cursor-pointer bg-white px-2 has-checked:bg-ink has-checked:text-paper sm:px-5">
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
            className={`chip min-h-12 bg-ink text-paper ${categories ? 'col-span-2 lg:col-span-1' : ''}`}
          >
            {t('apply')}
          </button>
        </div>
        {(categories || category) && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-label font-heavy">
              {t('date')}
              <input
                type="date"
                name="date"
                defaultValue={filters.date}
                className="mt-1 block min-h-12 rounded-field border-2 border-ink bg-white px-2 text-base"
              />
            </label>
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
          </div>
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
