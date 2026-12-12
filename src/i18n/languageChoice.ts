import { routing, type Locale } from './routing'

/**
 * The language a visitor last picked with the language switch. It's written only when they
 * click it, and read only on the home page (see `src/proxy.ts`). It holds a language code
 * and nothing else, so it's a preference and not a tracking cookie.
 */
export const LANGUAGE_COOKIE = 'language'

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365

/** Remembers the visitor's language choice. Runs in the browser, from the language switch. */
export function rememberLanguage(locale: Locale) {
  const secure = window.location.protocol === 'https:' ? '; secure' : ''
  document.cookie = `${LANGUAGE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax${secure}`
}

/** The remembered language, if it's one the site has. */
export function rememberedLanguage(value: string | undefined): Locale | undefined {
  return routing.locales.find((locale) => locale === value)
}
