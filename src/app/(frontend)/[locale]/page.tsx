import type { Metadata } from 'next'
import type { Locale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { localeAlternates } from '@/i18n/metadata'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params

  return { alternates: localeAlternates(locale as Locale, '/') }
}

// Placeholder home page until M2 adds Listings.
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale as Locale)
  const t = await getTranslations('HomePage')
  const site = await getTranslations('Site')

  return (
    <>
      <h1>{site('name')}</h1>
      <p>{t('tagline')}</p>
      <p>{t('comingSoon')}</p>
    </>
  )
}
