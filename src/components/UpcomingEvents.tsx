import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'

import type { AreaSummary } from '@/data/browse'
import { searchEvents, type Query } from '@/data/listingSearch'
import { Link } from '@/i18n/navigation'

import { BrowseControls } from './BrowseControls'
import { ListingGrid } from './ListingGrid'
import { browseLink } from './browseLinks'

export async function UpcomingEvents({ query, areas }: { query: Query; areas: AreaSummary[] }) {
  const locale = await getLocale()
  const t = await getTranslations('Browse')
  const path = '/events'
  const { items, page, pages, filters, days } = await searchEvents(locale, query)
  const choices = ['all', 'weekend', 'week', ...days]
  const activeDay = filters.day || 'all'
  const label = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    weekday: 'short',
  })
  return (
    <section id="events" className="wrap-site scroll-mt-4 pt-4 pb-10">
      <div className="mb-5 flex items-center gap-3">
        <Image src="/art/roadrunner.svg" width={94} height={67} alt="" className="w-18 sm:w-23.5" />
        <h1>{(await getTranslations('EventsPage'))('title')}</h1>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {choices.map((day) => (
          <Link
            key={day}
            href={browseLink(path, { ...filters, day })}
            aria-current={activeDay === day ? 'date' : undefined}
            className="chip grow bg-gold px-3 aria-[current=date]:bg-ink aria-[current=date]:text-paper"
          >
            {day === 'all' || day === 'weekend' || day === 'week'
              ? t(day)
              : label.format(new Date(day)) + ' ' + new Date(day).getUTCDate()}
          </Link>
        ))}
      </div>
      <BrowseControls path={path} areas={areas} filters={filters} />
      <h2 className="mt-6">{t('events')}</h2>
      <ListingGrid path={path} listings={items} filters={filters} page={page} pages={pages} />
    </section>
  )
}
