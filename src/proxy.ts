import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'

import { LANGUAGE_COOKIE, rememberedLanguage } from './i18n/languageChoice'
import { routing } from './i18n/routing'

const intl = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  return homeInRememberedLanguage(request) ?? intl(request)
}

/**
 * Someone arriving at `/` who picked Spanish last time goes to `/es`. Only the home page
 * does this: every other URL stays in its own language. Clicks within the site never
 * redirect (`Sec-Fetch-Site: same-origin`), so the English home link still works.
 */
function homeInRememberedLanguage(request: NextRequest) {
  if (request.nextUrl.pathname !== '/') return
  if (request.headers.get('sec-fetch-site') === 'same-origin') return

  const locale = rememberedLanguage(request.cookies.get(LANGUAGE_COOKIE)?.value)
  if (!locale || locale === routing.defaultLocale) return

  const url = request.nextUrl.clone()
  url.pathname = `/${locale}`
  const response = NextResponse.redirect(url, 307)
  // The redirect depends on this visitor's cookie, so no cache may keep it.
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = {
  // Public pages only: not the admin, the API, analytics (`/ingest`, rewritten to PostHog in
  // next.config.ts), Next's own files, or anything with a file extension. Next reads the
  // matcher statically, so `ingest` is written out: keep it in step with `ingestPath`.
  matcher: ['/((?!admin|api|ingest|_next|_vercel|.*\\..*).*)'],
}
