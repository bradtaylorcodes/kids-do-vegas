import type { Metadata } from 'next'

import { getPathname } from './navigation'
import { routing, type Locale, type Pathname } from './routing'

/**
 * The canonical URL of a page and the hreflang links pairing it with its counterpart in
 * the other language. Relative here; the root layout's `metadataBase` makes them absolute.
 */
export function localeAlternates(locale: Locale, href: Pathname): Metadata['alternates'] {
  const languages = Object.fromEntries(
    routing.locales.map((l) => [l, getPathname({ locale: l, href })]),
  )

  return {
    canonical: languages[locale],
    languages: { ...languages, 'x-default': languages[routing.defaultLocale] },
  }
}
