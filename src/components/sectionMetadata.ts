import type { Locale } from 'next-intl'
import { getTranslations } from 'next-intl/server'

import { localeAlternates } from '@/i18n/metadata'

import type { Query } from './browseFilters'

export type SectionProps = { params: Promise<{ locale: Locale }>; searchParams: Promise<Query> }

const sections = {
  '/things-to-do': 'ThingsToDoPage',
  '/resources': 'ResourcesPage',
  '/search': 'SearchPage',
  '/events': 'EventsPage',
  '/areas': 'AreasPage',
  '/about': 'AboutPage',
} as const

export function sectionMetadata(path: keyof typeof sections) {
  return async function generateMetadata({ params }: SectionProps) {
    const { locale } = await params
    const t = await getTranslations({ locale, namespace: sections[path] })
    return {
      title: t('title'),
      description: t('description'),
      alternates: localeAlternates(locale, path),
    }
  }
}
