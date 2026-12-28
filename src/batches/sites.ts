import { isWebsiteUrl } from '../fields/website'
import type { Batch } from './format'
import { refusedSites } from './vocabulary'

/** Why someone can't save a page for this batch, or undefined if they can. */
export const siteProblem = (
  url: string,
  savedBy: 'agent' | 'editor',
  { sites }: Batch,
): string | undefined => {
  if (!isWebsiteUrl(url)) return `"${url}" isn't a full web address.`
  const host = new URL(url).hostname
  if (refusedSites.some((site) => host === site || host.endsWith(`.${site}`))) {
    return `${host} is a site we don't use.`
  }
  if (!Object.hasOwn(sites, host)) {
    return `${host} isn't in batch.json. Check its terms and robots.txt first.`
  }
  if (sites[host].savedBy === 'editor' && savedBy !== 'editor') {
    return `Only the Editor can save pages from ${host}.`
  }
  return undefined
}
