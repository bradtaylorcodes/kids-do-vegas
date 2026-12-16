import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import React from 'react'

import { listingLang, TranslationNote } from '@/components/TranslationNote'
import { getEvent } from '@/data/events'
import { lasVegasTimeRange } from '@/fields/lasVegasTime'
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
  if (!event) return {}

  return {
    title: event.title,
    description: event.description ?? undefined,
    alternates: localeAlternates(locale as Locale, {
      pathname: '/events/[slug]',
      params: { slug },
    }),
  }
}

// A placeholder until M2 designs the Event page. An Event that has ended still shows.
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
    <article>
      <h1 lang={lang}>{event.title}</h1>
      <TranslationNote locale={locale} status={event.translationStatus} />
      {event.description && <p lang={lang}>{event.description}</p>}
      <dl>
        <dt>{t('when')}</dt>
        <dd>{lasVegasTimeRange(event.startsAt, event.endsAt, locale)}</dd>
        <dt>{t('location')}</dt>
        <dd>
          {location
            ? location.area
              ? `${location.name}, ${location.area}`
              : location.name
            : t('valleyWide')}
        </dd>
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
    </article>
  )
}
