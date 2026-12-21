import type { RelatedEvent } from '@/data/events'
import { lasVegasTimeZone } from '@/fields/lasVegasTime'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { FreeTag } from './FreeTag'
import { RecommendedAges } from './RecommendedAges'
import { listingLang, TranslationNote } from './TranslationNote'

export function EventCard({ event, locale }: { event: RelatedEvent; locale: Locale }) {
  const start = new Date(event.startsAt)
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: lasVegasTimeZone, ...options })
  return (
    <Link
      className="flex items-start gap-4 rounded-card border-2 border-ink bg-white p-4 no-underline shadow-tile hover:bg-sand"
      href={{ pathname: '/events/[slug]', params: { slug: event.slug } }}
    >
      <time
        dateTime={event.startsAt}
        className="grid min-w-15 rounded-field bg-sky p-2 text-center text-sm uppercase"
      >
        {format({ month: 'short' }).format(start)}
        <b className="font-display text-2xl">{format({ day: 'numeric' }).format(start)}</b>
      </time>
      <div className="space-y-1">
        <h3 lang={listingLang(locale, event.translationStatus)}>{event.title}</h3>
        <TranslationNote locale={locale} status={event.translationStatus} />
        <p>
          {format({ timeStyle: 'short' }).formatRange(start, new Date(event.endsAt))} ·{' '}
          {event.location}
        </p>
        <p className="text-label">
          <RecommendedAges range={event.ageRange} /> {event.free && <FreeTag />}
        </p>
      </div>
    </Link>
  )
}
