import { getTranslations } from 'next-intl/server'
import React from 'react'

import type { TranslationStatus } from '@/fields/translationStatus'
import type { Locale } from '@/i18n/routing'

const spanish: Locale = 'es'

/**
 * The language of a Listing's own text on a page: English on a Spanish page of a Not
 * translated Listing, which shows its English text. Otherwise the page's language.
 */
export const listingLang = (locale: Locale, status: TranslationStatus): 'en' | undefined =>
  locale === spanish && status === 'not-translated' ? 'en' : undefined

/**
 * The Translation Note under a Listing's title: on Spanish pages only, for a Listing that is
 * Not translated or Automatic. English pages and Edited Listings show none.
 */
export async function TranslationNote({
  locale,
  status,
}: {
  locale: Locale
  status: TranslationStatus
}) {
  if (locale !== spanish || status === 'edited') return null
  const t = await getTranslations({ locale, namespace: 'TranslationNote' })

  return (
    <p className="inline-block rounded-tag bg-gold px-2.75 py-1 text-sm font-heavy">
      {t(status === 'automatic' ? 'automatic' : 'notTranslated')}
    </p>
  )
}
