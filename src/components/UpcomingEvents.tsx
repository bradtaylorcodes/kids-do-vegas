import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'

import { getEventsBetween, type Option } from '@/data/browse'
import { dateInLasVegas, lasVegasTime } from '@/fields/lasVegasTime'
import { Link } from '@/i18n/navigation'

import { BrowseControls } from './BrowseControls'
import { ListingGrid } from './ListingGrid'
import { browseLink, matches, readFilters, type Query } from './browseFilters'

export async function UpcomingEvents({
  query,
  areas,
  full = false,
}: {
  query: Query
  areas: Option[]
  full?: boolean
}) {
  const locale = await getLocale()
  const t = await getTranslations('Browse')
  const path = full ? '/events' : '/'
  const now = new Date()
  const today = dateInLasVegas(now)
  // Advance calendar dates before converting midnight to Vegas time, including DST weeks.
  const date = (offset: number) => {
    const day = new Date(today + 'T00:00:00Z')
    day.setUTCDate(day.getUTCDate() + offset)
    return day.toISOString().slice(0, 10)
  }
  const days = Array.from({ length: 7 }, (_, i) => date(i))
  const weekend =
    new Date(today).getUTCDay() === 0
      ? [today]
      : days.filter((day) => [0, 6].includes(new Date(day).getUTCDay()))
  const events = (
    await getEventsBetween(
      locale,
      lasVegasTime(today, '00:00').toISOString(),
      full ? undefined : lasVegasTime(date(7), '00:00').toISOString(),
    )
  ).filter((event) => new Date(event.endsAt) > now)
  const filters = readFilters(query)
  const defaultDay = full
    ? 'all'
    : events.filter((event) => weekend.includes(dateInLasVegas(event.startsAt))).length >= 4
      ? 'weekend'
      : 'week'
  const choices = full ? ['all', 'weekend', 'week', ...days] : ['weekend', 'week', ...days]
  // Links carry `day` only once a visitor picks one, so the default is chosen afresh each visit.
  const activeDay = choices.includes(filters.day) ? filters.day : defaultDay
  const selected = activeDay === 'weekend' ? weekend : activeDay === 'week' ? days : [activeDay]
  const listings = events.filter(
    (event) =>
      (activeDay === 'all' || selected.includes(dateInLasVegas(event.startsAt))) &&
      matches(event, filters),
  )
  const label = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    weekday: 'short',
  })
  return (
    <section id="events" className="wrap-site scroll-mt-4 pt-4 pb-10">
      <div className="mb-5 flex items-center gap-3">
        <Image src="/art/roadrunner.svg" width={94} height={67} alt="" className="w-18 sm:w-23.5" />
        {full ? (
          <h1>{(await getTranslations('EventsPage'))('title')}</h1>
        ) : (
          <h2>{t('weekTitle')}</h2>
        )}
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
      {full && <h2 className="mt-6">{t('events')}</h2>}
      <ListingGrid
        path={path}
        listings={full ? listings : listings.slice(0, 4)}
        filters={filters}
        page={Number(query.page)}
      />
      {!full && (
        <div className="mt-6 text-center">
          <Link href="/events" className="chip bg-white">
            {t('allEvents')} →
          </Link>
        </div>
      )}
    </section>
  )
}
