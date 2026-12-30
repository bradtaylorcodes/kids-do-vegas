import { z } from 'zod'

import { checkBatch, type BatchInput, type CheckedListing } from './check'
import { claimsOf, factsByRule } from './claims'
import { ageText, costText, factLabels, factText, seasonText } from './display'
import type { ResearchedListing } from './format'

/** What the Editor decided about one fact. "serious" is a wrong place, a closed park or an invented Amenity. */
const markSchema = z.strictObject({
  mark: z.enum(['right', 'wrong', 'serious']),
  note: z.string().optional(),
})

const listingReviewSchema = z.strictObject({
  /** Seconds the Editor spent on it. */
  seconds: z.number().min(0),
  /** Anything missing or wrong that isn't about one fact. */
  note: z.string(),
  /** By item id, so a fact that changes has to be checked again. */
  marks: z.record(z.string(), markSchema),
})

/** `review.json`: the Editor's check of each fact, by candidate. */
export const reviewSchema = z.record(z.string(), listingReviewSchema)

export const savedReviewSchema = z.strictObject({
  candidate: z.string(),
  review: listingReviewSchema,
})

export type Review = z.infer<typeof reviewSchema>

export type ReviewItem = {
  id: string
  label: string
  value: string
  /** The page to compare with, and what it says. Missing if no page states it. */
  url?: string
  quote?: string
  /** Why there is no quote. */
  basis?: string
}

/** What visitors would see that the Editor hasn't already settled by approving a rule. */
export const reviewItems = (listing: ResearchedListing, batch: BatchInput['batch']) => {
  const claims = claimsOf(listing, batch)
  const claimNamed = (name: string) => claims.find((claim) => claim.name === name)!.claim
  const items: ReviewItem[] = listing.facts.map((fact, i) => ({
    id: claims[i].claim,
    label: factLabels[fact.field],
    value: factText(fact),
    url: listing.sources[fact.source]?.url,
    quote: fact.quote,
  }))
  if (listing.area) {
    const basis = 'Decided from the address.'
    items.push({ id: `area ${listing.area}`, label: 'Area', value: listing.area, basis })
  }
  if (listing.website) {
    const { website } = listing
    items.push({ id: `website ${website}`, label: 'Website', value: website, url: website })
  }
  if (listing.description) {
    const basis = 'Written by AI from the pages above.'
    const value = listing.description
    items.push({ id: claimNamed('description'), label: 'Description', value, basis })
  }
  return items
}

/** What the Editor's own rules filled in, shown for reference and not reviewed. */
export const filledByRule = (listing: ResearchedListing, batch: BatchInput['batch']): string[] => {
  const { costTier, ageRange, splashPadSeason } = factsByRule(listing, batch)
  return [
    ...(costTier ? ['Free'] : []),
    ...(ageRange ? [`Ages ${ageText(ageRange)}`] : []),
    ...(splashPadSeason ? [`Splash pad ${seasonText(splashPadSeason)}`] : []),
  ]
}

/** What the Editor chose because no page says it, shown for reference and not reviewed. */
const decidedText = ({ editorDecided }: ResearchedListing): string[] => {
  if (!editorDecided) return []
  const { costTier, ageRange, note, on } = editorDecided
  const what = [costTier && costText(costTier), ageRange && `ages ${ageText(ageRange)}`]
  return [`You decided on ${on}: ${what.filter(Boolean).join(', ')}. ${note}`]
}

/**
 * Whether the Editor marked everything about a Listing right, as it now stands. A note says
 * something is missing or wrong, so it has to be dealt with and removed first.
 */
export const isApproved = (
  listing: ResearchedListing,
  batch: BatchInput['batch'],
  review: Review,
): boolean => {
  const reviewed = review[listing.candidate]
  return (
    Boolean(reviewed) &&
    !reviewed.note.trim() &&
    reviewItems(listing, batch).every(({ id }) => reviewed.marks[id]?.mark === 'right')
  )
}

const inReview = ({ batch, listings }: BatchInput) => {
  const { sample } = batch
  if (!sample) return () => true
  const missing = sample.filter((name) => !listings.some(({ candidate }) => candidate === name))
  if (missing.length) {
    throw new Error(`In the sample but not researched: ${missing.join(', ')}`)
  }
  return ({ candidate }: ResearchedListing) => sample.includes(candidate)
}

export type Score = {
  trialListings: number
  ready: number
  checkedFacts: number
  wrongFacts: number
  /** Serious errors in ready Listings. */
  seriousErrors: number
  uncheckedFacts: number
  seconds: number
}

/**
 * The trial's numbers (#96). Every Listing counts towards `ready`, but only the sample towards the
 * rest, and only marks on facts as they now stand.
 */
export const scoreTrial = (input: BatchInput, results: CheckedListing[], review: Review): Score => {
  const score: Score = {
    trialListings: input.candidates.filter(({ decision }) => decision === 'trial').length,
    ready: results.filter(({ status }) => status === 'ready').length,
    checkedFacts: 0,
    wrongFacts: 0,
    seriousErrors: 0,
    uncheckedFacts: 0,
    seconds: 0,
  }
  const reviewing = inReview(input)
  input.listings.forEach((listing, i) => {
    if (!reviewing(listing)) return
    const reviewed = review[listing.candidate]
    score.seconds += reviewed?.seconds ?? 0
    for (const { id } of reviewItems(listing, input.batch)) {
      const mark = reviewed?.marks[id]?.mark
      if (!mark) {
        score.uncheckedFacts += 1
        continue
      }
      score.checkedFacts += 1
      if (mark !== 'right') score.wrongFacts += 1
      if (mark === 'serious' && results[i].status === 'ready') score.seriousErrors += 1
    }
  })
  return score
}

/** Everything the review page shows. */
export const reviewData = (input: BatchInput, review: Review) => {
  const results = checkBatch(input)
  const reviewing = inReview(input)
  return {
    score: scoreTrial(input, results, review),
    listings: input.listings.flatMap((listing, i) =>
      reviewing(listing)
        ? {
            candidate: listing.candidate,
            status: results[i].status,
            problems: results[i].problems.map(({ message }) => message),
            confirmed: [
              ...listing.editorConfirmed.map(({ note, on }) => `You confirmed on ${on}: ${note}`),
              ...decidedText(listing),
            ],
            byRule: filledByRule(listing, input.batch),
            suggestedAmenities: listing.suggestions.amenities ?? [],
            items: reviewItems(listing, input.batch),
            review: review[listing.candidate] ?? { seconds: 0, note: '', marks: {} },
          }
        : [],
    ),
  }
}
