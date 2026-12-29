/** The Directories by URL, with the Category and Listing placement each one shows. */
const memberships = { '/things-to-do': 'outings', '/resources': 'family' } as const

export type Directory = keyof typeof memberships
export const directoryPaths = Object.keys(memberships) as Directory[]
export const isDirectory = (path: unknown): path is Directory =>
  typeof path === 'string' && path in memberships

export function inDirectory(placement: string | null | undefined, path: Directory) {
  return placement === 'both' || placement === memberships[path]
}
