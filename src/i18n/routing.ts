import { defineRouting } from 'next-intl/routing'

/**
 * Public site routing: English at the root, Spanish under `/es` with translated path
 * segments. Slugs are shared by both languages, so only the fixed segments are listed.
 */
export const routing = defineRouting({
  locales: ['en', 'es'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // Each language has its own URL, and the browser's language is never used. The switch
  // remembers the visitor's choice in our own cookie, read only on the home page
  // (`src/i18n/languageChoice.ts`). next-intl's cookie would apply to every URL.
  localeDetection: false,
  localeCookie: false,
  // hreflang links are rendered in each page's <head> instead.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/things-to-do': { en: '/things-to-do', es: '/que-hacer' },
    '/search': { en: '/search', es: '/buscar' },
    '/resources': { en: '/resources', es: '/recursos' },
    '/places/[slug]': { en: '/places/[slug]', es: '/lugares/[slug]' },
    '/services/[slug]': { en: '/services/[slug]', es: '/servicios/[slug]' },
    '/events': { en: '/events', es: '/eventos' },
    '/events/[slug]': { en: '/events/[slug]', es: '/eventos/[slug]' },
    '/categories/[slug]': { en: '/categories/[slug]', es: '/categorias/[slug]' },
    '/areas': { en: '/areas', es: '/areas' },
    '/areas/[slug]': { en: '/areas/[slug]', es: '/areas/[slug]' },
    '/about': { en: '/about', es: '/acerca-de' },
  },
})

export type Locale = (typeof routing.locales)[number]
export type Pathname = keyof typeof routing.pathnames

export const detailPaths = {
  place: '/places/[slug]',
  service: '/services/[slug]',
  event: '/events/[slug]',
} as const
