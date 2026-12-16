import type { Metadata } from 'next'

import { getPathname } from './navigation'
import { routing, type Locale } from './routing'

/** A page in either language: a fixed pathname, or a dynamic one with its params. */
export type Href = Parameters<typeof getPathname>[0]['href']

/**
 * The canonical URL of a page and the hreflang links pairing it with its counterpart in
 * the other language. Relative here; the root layout's `metadataBase` makes them absolute.
 */
export function localeAlternates(locale: Locale, href: Href): Metadata['alternates'] {
  const languages = Object.fromEntries(
    routing.locales.map((l) => [l, getPathname({ locale: l, href })]),
  )

  return {
    canonical: languages[locale],
    languages: { ...languages, 'x-default': languages[routing.defaultLocale] },
  }
}
