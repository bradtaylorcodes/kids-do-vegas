import type { Filters } from '@/data/listingSearch'
import { getPathname } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

import { browseLink, type BrowsePath } from './browseLinks'

/** getPathname drops the hash. Restore it for native forms and redirects. */
export function browseUrl(
  locale: Locale,
  path: BrowsePath,
  filters: Partial<Filters> = {},
  page = 1,
) {
  const href = browseLink(path, filters, page)
  return getPathname({ locale, href }) + '#' + href.hash
}
