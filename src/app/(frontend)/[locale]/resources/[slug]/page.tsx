import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import React from 'react'

import { listingLang, TranslationNote } from '@/components/TranslationNote'
import { locationLabel } from '@/data/relations'
import { getResource } from '@/data/resources'
import { localeAlternates } from '@/i18n/metadata'
import type { Locale } from '@/i18n/routing'

type Props = { params: Promise<{ locale: string; slug: string }> }

// Nothing is rendered at build time. Each Resource renders on its first request, and stays
// cached until a save revalidates it (src/data/cachedRead.ts). A 404 is cached the same way.
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const resource = await getResource(slug, locale as Locale)
  if (!resource) return {}

  return {
    title: resource.title,
    description: resource.description ?? undefined,
    alternates: localeAlternates(locale as Locale, {
      pathname: '/resources/[slug]',
      params: { slug },
    }),
  }
}

// A placeholder until M2 designs the Resource page.
export default async function ResourcePage({ params }: Props) {
  const { locale: param, slug } = await params
  const locale = param as Locale
  setRequestLocale(locale)
  const resource = await getResource(slug, locale)
  if (!resource) notFound()
  const t = await getTranslations('ListingPage')
  const lang = listingLang(locale, resource.translationStatus)

  return (
    <article>
      <h1 lang={lang}>{resource.title}</h1>
      <TranslationNote locale={locale} status={resource.translationStatus} />
      {resource.description && <p lang={lang}>{resource.description}</p>}
      <dl>
        {resource.category && (
          <>
            <dt>{t('category')}</dt>
            <dd>{resource.category}</dd>
          </>
        )}
        <dt>{t('locations')}</dt>
        <dd>
          {resource.locations.length > 0 ? (
            <ul>
              {/* Two Locations can share a name, so the key includes the position. */}
              {resource.locations.map((location, index) => (
                <li key={`${index}-${location.name}`}>{locationLabel(location)}</li>
              ))}
            </ul>
          ) : (
            t('valleyWide')
          )}
        </dd>
        {resource.schedule && (
          <>
            <dt>{t('schedule')}</dt>
            <dd lang={lang}>{resource.schedule}</dd>
          </>
        )}
        {resource.priceNote && (
          <>
            <dt>{t('price')}</dt>
            <dd lang={lang}>{resource.priceNote}</dd>
          </>
        )}
      </dl>
    </article>
  )
}
