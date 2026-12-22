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
  // A dynamic page, like a Place, needs its params to link to the same Listing.
  const params = useParams()
  const search = useSearchParams()
  const query = Object.fromEntries(Array.from(search.keys(), (key) => [key, search.getAll(key)]))
  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale

  return (
    <Link
      className="inline-flex min-h-11 items-center justify-self-end gap-1.5 text-label font-heavy no-underline hover:underline sm:text-base lg:text-body"
      // @ts-expect-error -- The params always fit the current pathname.
      href={{ pathname, params, query }}
      locale={other}
      lang={other}
      hrefLang={other}
      title={t('switchToDescription')}
      onClick={() => rememberLanguage(other)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4" ry="10" />
        <path d="M2 12h20" />
      </svg>
      {t('switchTo')}
    </Link>
  )
}
