import type { Metadata } from 'next'

import { siteUrl } from '@/siteUrl'

import { getPathname } from './navigation'
import { routing, type Locale } from './routing'

/** A page in either language: a fixed pathname, or a dynamic one with its params. */
export type Href = Parameters<typeof getPathname>[0]['href']

/** Every language's version of a page, with `x-default` for visitors who read neither. */
function languageVersions(href: Href, urlOf: (locale: Locale, href: Href) => string) {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, urlOf(l, href)])) as Record<
    Locale,
    string
  >
  return { ...languages, 'x-default': languages[routing.defaultLocale] }
}

/**
 * The canonical URL of a page and the hreflang links pairing it with its counterpart in
 * the other language. Relative here; the root layout's `metadataBase` makes them absolute.
 */
export function localeAlternates(locale: Locale, href: Href): Metadata['alternates'] {
  const languages = languageVersions(href, (l, h) => getPathname({ locale: l, href: h }))
  return { canonical: languages[locale], languages }
}

/** A page's full URL, for structured data and the sitemap, which can't use relative ones. */
export const absoluteUrl = (locale: Locale, href: Href): string =>
  new URL(getPathname({ locale, href }), siteUrl()).href

/** A page's sitemap entries: one per language, each listing every language's version. */
export function sitemapEntries(href: Href) {
  const languages = languageVersions(href, absoluteUrl)
  return routing.locales.map((locale) => ({ url: languages[locale], alternates: { languages } }))
}
