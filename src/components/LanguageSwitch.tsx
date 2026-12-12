'use client'

import { useLocale, useTranslations } from 'next-intl'
import React from 'react'

import { rememberLanguage } from '@/i18n/languageChoice'
import { Link, usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

/** Links to the page being viewed, in the other language, and remembers the choice. */
export function LanguageSwitch() {
  const t = useTranslations('LanguageSwitch')
  const locale = useLocale()
  const pathname = usePathname()
  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale

  return (
    <Link
      href={pathname}
      locale={other}
      lang={other}
      hrefLang={other}
      title={t('switchToDescription')}
      onClick={() => rememberLanguage(other)}
    >
      {t('switchTo')}
    </Link>
  )
}
