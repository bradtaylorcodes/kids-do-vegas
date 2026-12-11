import { defineRouting } from 'next-intl/routing'

/**
 * Public site routing: English at the root, Spanish under `/es` with translated path
 * segments. Slugs are shared by both languages, so only the fixed segments are listed.
 */
export const routing = defineRouting({
  locales: ['en', 'es'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // Each language has its own URL. Visitors pick a language with the language switch,
  // and nothing is remembered in a cookie.
  localeDetection: false,
  localeCookie: false,
  // hreflang links are rendered in each page's <head> instead.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/resources': { en: '/resources', es: '/recursos' },
    '/events': { en: '/events', es: '/eventos' },
    '/areas': { en: '/areas', es: '/areas' },
  },
})

export type Locale = (typeof routing.locales)[number]
export type Pathname = keyof typeof routing.pathnames
