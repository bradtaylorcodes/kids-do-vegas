import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import React from 'react'

import { AtLocation } from '@/components/AtLocation'
import { ReportProblem } from '@/components/ReportProblem'
import { FreeTag } from '@/components/FreeTag'
import { listingLang, TranslationNote } from '@/components/TranslationNote'
import { getEvent } from '@/data/events'
import { locationLabel } from '@/data/relations'
import { lasVegasDateTime, lasVegasTimeRange } from '@/fields/lasVegasTime'
import { localeAlternates } from '@/i18n/metadata'
import type { Locale } from '@/i18n/routing'

type Props = { params: Promise<{ locale: string; slug: string }> }

// Nothing is rendered at build time. Each Event renders on its first request, and stays
// cached until a save revalidates it or the hour is up (src/data/cachedRead.ts). A 404 is
// cached the same way.
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const event = await getEvent(slug, locale as Locale)
  if (!event) notFound()
  // Many Events share a title and description, such as a weekly storytime at each branch.
  const start = lasVegasDateTime(event.startsAt, locale)
  const where = event.location?.name ?? event.organization
  const when = lasVegasTimeRange(event.startsAt, event.endsAt, locale)

  return {
    title: [event.title, where, start].filter(Boolean).join(' · '),
    description: [[event.title, when, where].filter(Boolean).join(' · '), event.description?.trim()]
      .filter(Boolean)
      .join('. '),
    alternates: localeAlternates(locale as Locale, {
      pathname: '/events/[slug]',
      params: { slug },
    }),
  }
}

// A placeholder until M3 finishes the Event page (PRD PUB-7). An Event that has ended still shows.
export default async function EventPage({ params }: Props) {
  const { locale: param, slug } = await params
  const locale = param as Locale
  setRequestLocale(locale)
  const event = await getEvent(slug, locale)
  if (!event) notFound()
  const t = await getTranslations('ListingPage')
  const lang = listingLang(locale, event.translationStatus)
  const { location } = event

  return (
    <article className="wrap-site grid items-start gap-6 py-7 sm:py-10 md:grid-cols-[3fr_2fr]">
      <div className="listing-card space-y-4 p-6 sm:p-8">
        <h1 className="text-title" lang={lang}>
          {event.title}
        </h1>
        <TranslationNote locale={locale} status={event.translationStatus} />
        {event.description && <p lang={lang}>{event.description}</p>}
        {event.free && <FreeTag />}
      </div>
      <dl className="listing-facts">
        <dt>{t('when')}</dt>
        <dd>{lasVegasTimeRange(event.startsAt, event.endsAt, locale)}</dd>
        <dt>{t('location')}</dt>
        <dd>{location ? locationLabel(location) : t('valleyWide')}</dd>
        {event.organization && (
          <>
            <dt>{t('organization')}</dt>
            <dd>{event.organization}</dd>
          </>
        )}
        {event.priceNote && (
          <>
            <dt>{t('price')}</dt>
            <dd lang={lang}>{event.priceNote}</dd>
          </>
        )}
      </dl>
      <AtLocation locations={location ? [location] : []} />
      <ReportProblem listing={event.id} />
    </article>
  )
}
