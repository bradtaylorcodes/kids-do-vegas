import createMiddleware from 'next-intl/middleware'

import { routing } from './i18n/routing'

export default createMiddleware(routing)

export const config = {
  // Public pages only: not the admin, the API, Next's own files, or anything with a file extension.
  matcher: ['/((?!admin|api|_next|_vercel|.*\\..*).*)'],
}
