import { oldestAge, youngestAge } from '../fields/listing'
import type { AgeRange, Batch, Fact, ResearchedListing, Season } from './format'

/** Something the second AI pass judges. Its verdict repeats `claim` exactly. */
export type Claim = { name: string; claim: string }

export const factClaim = (fact: Fact): string => {
  const { field, value, source, quote } = fact
  const season = fact.field === 'amenity' ? fact.season : undefined
  return JSON.stringify({ field, value, ...(season ? { season } : {}), source, quote })
}

/** Every statement in a description must be supported by some source. */
export const descriptionClaim = (description: string): string =>
  JSON.stringify({ field: 'description', value: description })

export type ByRule = { costTier?: 'free'; ageRange?: AgeRange; splashPadSeason?: Season }

/**
 * What the Editor's rules for public parks fill in: Free, All Ages and the usual splash pad
 * season, unless a page says otherwise. Only for batches of public parks that turn them on. A stated fact, the
 * Editor's decision, or an Age Range the agent suggested because it doubts All Ages, comes first.
 */
export const factsByRule = (listing: ResearchedListing, batch: Batch): ByRule => {
  if (listing.kind !== 'place' || !listing.categories.includes('parks-playgrounds')) return {}
  const stated = (field: 'costTier' | 'ageRange') =>
    listing.facts.some((fact) => fact.field === field) || Boolean(listing.editorDecided?.[field])
  return {
    ...(batch.freeUnlessFeeStated && !stated('costTier') ? { costTier: 'free' } : {}),
    ...(batch.allAgesUnlessStated && !stated('ageRange') && !listing.suggestions.ageRange
      ? { ageRange: { min: youngestAge, max: oldestAge } }
      : {}),
    ...(batch.splashPadSeason &&
    listing.facts.some((f) => f.field === 'amenity' && f.value === 'Splash pad' && !f.season)
      ? { splashPadSeason: batch.splashPadSeason }
      : {}),
  }
}

/** The claims behind the rules, which are about what the pages don't say. */
const ruleClaims = ({ costTier, ageRange }: ByRule): Claim[] => [
  ...(costTier
    ? [
        {
          name: 'free entry',
          claim: JSON.stringify({ field: 'costTier', value: costTier, rule: 'no fee stated' }),
        },
      ]
    : []),
  ...(ageRange
    ? [
        {
          name: 'All Ages',
          claim: JSON.stringify({ field: 'ageRange', value: ageRange, rule: 'no ages stated' }),
        },
      ]
    : []),
]

/** How messages name a fact. */
export const factName = (fact: Fact): string =>
  fact.field === 'amenity' ? `amenity "${fact.value}"` : fact.field

/** Everything about a Listing that needs a verdict. */
export const claimsOf = (listing: ResearchedListing, batch: Batch): Claim[] => [
  ...listing.facts.map((fact) => ({ name: factName(fact), claim: factClaim(fact) })),
  ...ruleClaims(factsByRule(listing, batch)),
  ...(listing.description
    ? [{ name: 'description', claim: descriptionClaim(listing.description) }]
    : []),
]
