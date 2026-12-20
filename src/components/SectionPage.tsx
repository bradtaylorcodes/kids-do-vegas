import type { Metadata } from 'next'
import type { Locale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { HeaderBand } from './HeaderBand'
import { localeAlternates } from '@/i18n/metadata'
import type { Pathname } from '@/i18n/routing'

type Section = {
  // Fixed pathnames only: a dynamic one would need its params.
  href: Exclude<Pathname, '/' | `${string}[${string}]`>
  namespace: 'ResourcesPage' | 'EventsPage' | 'AreasPage'
}

/**
 * An empty section page (Resources, Events, Areas) until M2 and M4 fill it in.
 */
export function sectionPage({ href, namespace }: Section) {
  async function generateMetadata({
    params,
  }: {
    params: Promise<{ locale: string }>
  }): Promise<Metadata> {
    const { locale } = await params
    const t = await getTranslations({ locale: locale as Locale, namespace })

    return {
      title: t('title'),
      description: t('description'),
      alternates: localeAlternates(locale as Locale, href),
    }
  }

  async function Page({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params
    setRequestLocale(locale as Locale)
    const t = await getTranslations(namespace)
    const section = await getTranslations('SectionPage')

    return (
      <HeaderBand section={href}>
        <h1>{t('title')}</h1>
        <p>{t('description')}</p>
        <p>{section('comingSoon')}</p>
      </HeaderBand>
    )
  }

  return { generateMetadata, Page }
}
