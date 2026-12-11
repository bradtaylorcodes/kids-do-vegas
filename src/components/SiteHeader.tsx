import { getTranslations } from 'next-intl/server'
import React from 'react'

import { Link } from '@/i18n/navigation'

import { LanguageSwitch } from './LanguageSwitch'

export async function SiteHeader() {
  const t = await getTranslations('Navigation')

  return (
    <header>
      <Link href="/" aria-label={t('home')}>
        Kids Do Vegas
      </Link>
      <nav aria-label={t('label')}>
        <ul>
          <li>
            <Link href="/resources">{t('resources')}</Link>
          </li>
          <li>
            <Link href="/events">{t('events')}</Link>
          </li>
          <li>
            <Link href="/areas">{t('areas')}</Link>
          </li>
        </ul>
      </nav>
      <LanguageSwitch />
    </header>
  )
}
