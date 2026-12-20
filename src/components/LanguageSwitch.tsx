'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useParams, useSearchParams } from 'next/navigation'
import React from 'react'

import { rememberLanguage } from '@/i18n/languageChoice'
import { Link, usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

/** Links to the page being viewed, in the other language, and remembers the choice. */
export function LanguageSwitch() {
  const t = useTranslations('LanguageSwitch')
  const locale = useLocale()
  const pathname = usePathname()
  // A dynamic page, like a Resource, needs its params to link to the same Listing.
  const params = useParams()
  const search = useSearchParams()
  const query = Object.fromEntries(Array.from(search.keys(), (key) => [key, search.getAll(key)]))
  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale

  return (
    <Link
      className="inline-flex min-h-11 items-center justify-self-end text-label sm:text-base lg:text-body"
      // @ts-expect-error -- The params always fit the current pathname.
      href={{ pathname, params, query }}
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
