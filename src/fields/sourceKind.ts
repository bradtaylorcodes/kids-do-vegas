/** How a Listing came to us, from its `source` group. */
export const sourceKindOf = (source: unknown): string | undefined =>
  (source as { kind?: string } | null | undefined)?.kind

export const isResearched = (source: unknown): boolean => sourceKindOf(source) === 'researched'
