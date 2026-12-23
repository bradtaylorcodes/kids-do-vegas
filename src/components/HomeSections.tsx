import Image from 'next/image'
import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'

import { upcomingEvents, type CategorySummary } from '@/data/browse'
import { dateInLasVegas, daysAfter, lasVegasTime, lasVegasTimeZone } from '@/fields/lasVegasTime'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

import { topCategories } from './BrowseSections'
import { listingLang, TranslationNote } from './TranslationNote'
import { directories, type Directory } from './browseFilters'
import { categoryArt } from './categoryLook'

export async function HomeCategories({
  path,
  categories,
}: {
  path: Directory
  categories: CategorySummary[]
}) {
  const t = await getTranslations('HomePage')
  const browse = await getTranslations('Browse')
  const { title, all } = directories[path]
  const outings = path === '/things-to-do'
  const band = outings
    ? 'rounded-t-[50%_32px] bg-outings-light md:bg-outings'
    : 'bg-family-light md:bg-family'
  const columns = outings
    ? 'grid-cols-3'
    : 'grid-cols-2 min-[560px]:grid-cols-4 md:grid-cols-2 xl:grid-cols-4'
  return (
    <section className={`py-9 md:py-12 ${band}`}>
      <div className="wrap-site">
        <div className="mb-7 flex items-center justify-between gap-3">
          <h2>{browse(title)}</h2>
          <Link
            className="flex min-h-11 shrink-0 items-center text-sm md:text-body"
            href={path}
            aria-label={`${t('viewAll')} · ${browse(all)}`}
          >
            {t('viewAll')} →
          </Link>
        </div>
        <div className={`grid gap-x-2 gap-y-6 md:gap-4 ${columns}`}>
          {topCategories(categories, path).map(({ slug, name }) => {
            const { icon, color } = categoryArt(slug)
            return (
              <Link
                key={slug}
                href={{ pathname: '/categories/[slug]', params: { slug } }}
                className={`group flex flex-col items-center gap-2 rounded-card text-center font-display text-base leading-tight font-semibold tracking-display wrap-anywhere no-underline max-md:bg-transparent md:flex-row md:gap-3 md:border-2 md:p-3 md:text-left md:text-lg md:shadow-press md:hover:-translate-y-1 xl:p-4 xl:text-xl ${color}`}
              >
                <span
                  className={`grid size-20 shrink-0 place-items-center rounded-full min-[560px]:size-24 md:size-12 xl:size-15 ${color}`}
                >
                  <Image
                    src={`/art/${icon}.svg`}
                    alt=""
                    width={72}
                    height={72}
                    className="h-auto w-[70%] md:w-full"
                  />
                </span>
                <span className="max-md:group-hover:underline">{name}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

const badgeColors = ['bg-gold', 'bg-tile-pink', 'bg-tile-green']

export async function ThisWeek({ locale }: { locale: Locale }) {
  // Recheck the clock on each visit so ended events disappear between cache refreshes.
  await connection()
  const today = dateInLasVegas(new Date())
  const end = lasVegasTime(daysAfter(today, 7), '00:00')
  const week = await upcomingEvents(locale, end.toISOString())
  // Prefer different dates, then fill any open slots in chronological order.
  const firstOfDay = week
    .filter(
      (event, index) =>
        index === 0 || dateInLasVegas(event.startsAt) !== dateInLasVegas(week[index - 1].startsAt),
    )
    .slice(0, 3)
  const picks = new Set(firstOfDay)
  for (const event of week) {
    if (picks.size === 3) break
    picks.add(event)
  }
  const events = week.filter((event) => picks.has(event))
  if (!events.length) return null
  const t = await getTranslations('HomePage')
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: lasVegasTimeZone, ...options })
  const day = format({ day: 'numeric' })
  const weekday = format({ weekday: 'short' })
  const time = format({ timeStyle: 'short' })
  return (
    <section id="events" className="wrap-site py-8 md:py-11">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2>{t('week')}</h2>
        <Link className="flex min-h-11 items-center text-sm md:text-body" href="/events">
          {t('events')} →
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {events.map((event, index) => {
          const start = new Date(event.startsAt)
          return (
            <article key={event.id}>
              <Link
                href={{ pathname: '/events/[slug]', params: { slug: event.slug } }}
                className="flex h-full items-start gap-3 rounded-card border-2 border-ink bg-white p-3 no-underline shadow-press hover:-translate-y-1 xl:gap-4 xl:p-5"
              >
                <time
                  dateTime={event.startsAt}
                  className={`grid min-w-15 shrink-0 rounded-field p-2 text-center text-sm uppercase xl:min-w-18 ${badgeColors[index]}`}
                >
                  {weekday.format(start)}
                  <b className="font-display text-[30px] leading-none font-semibold">
                    {day.format(start)}
                  </b>
                </time>
                <div className="min-w-0 space-y-1 wrap-anywhere">
                  <h3 lang={listingLang(locale, event.translationStatus)}>{event.title}</h3>
                  <p className="text-base font-meta">{event.locations[0]?.name}</p>
                  <p className="text-label">{time.format(start)}</p>
                  <TranslationNote locale={locale} status={event.translationStatus} />
                </div>
              </Link>
            </article>
          )
        })}
      </div>
    </section>
  )
}
