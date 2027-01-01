import { z } from 'zod'

/**
 * The files of a research batch, described in `docs/batches/README.md`. Unknown keys are refused,
 * so a misspelt field is reported instead of being lost.
 */

const text = z.string().trim().min(1)

const monthAndDay = {
  startMonth: z.number(),
  startDay: z.number(),
  endMonth: z.number(),
  endDay: z.number(),
}
const seasonSchema = z.strictObject(monthAndDay)

/** Whole months, as Listings store them. */
const ageRangeSchema = z.strictObject({ min: z.number(), max: z.number() })

const evidence = { source: text, quote: text }

const factSchema = z.discriminatedUnion('field', [
  z.strictObject({ field: z.literal('title'), value: text, ...evidence }),
  // Who runs it, when that's a larger group than the Listing itself.
  z.strictObject({ field: z.literal('organization'), value: text, ...evidence }),
  z.strictObject({ field: z.literal('address'), value: text, ...evidence }),
  z.strictObject({ field: z.literal('phone'), value: text, ...evidence }),
  z.strictObject({ field: z.literal('hours'), value: text, ...evidence }),
  z.strictObject({ field: z.literal('schedule'), value: text, ...evidence }),
  z.strictObject({ field: z.literal('priceNote'), value: text, ...evidence }),
  z.strictObject({ field: z.literal('costTier'), value: z.enum(['free', 'paid']), ...evidence }),
  z.strictObject({ field: z.literal('ageRange'), value: ageRangeSchema, ...evidence }),
  z.strictObject({ field: z.literal('season'), value: seasonSchema, ...evidence }),
  z.strictObject({
    field: z.literal('amenity'),
    value: text,
    season: seasonSchema.optional(),
    ...evidence,
  }),
])

/** `batch.json`: the sites the batch may use, once their terms and robots.txt were checked. */
export const batchSchema = z.strictObject({
  /** The Editor's rules for public parks (`factsByRule`). */
  freeUnlessFeeStated: z.boolean().default(false),
  allAgesUnlessStated: z.boolean().default(false),
  splashPadSeason: seasonSchema.optional(),
  /** The candidates the Editor reviews, drawn at random. Everything researched, if not given. */
  sample: z.array(text).min(1).optional(),
  sites: z.record(
    text,
    z.strictObject({
      /** Who may open its pages: the agent, or only the Editor, who saves them. */
      savedBy: z.enum(['agent', 'editor']),
      /** What its terms and robots.txt say. */
      rules: text,
      /** Set for a city's open data rather than its website, which visitors are told. */
      cityData: z.boolean().optional(),
    }),
  ),
})

/** `listings/<name>.json`: one researched Listing. */
export const listingSchema = z.strictObject({
  /** The candidate's name in `candidates.csv`. */
  candidate: text,
  kind: z.enum(['place', 'service']),
  categories: z.array(text),
  area: text.optional(),
  website: text.optional(),
  /** Original wording, never copied from a source. */
  description: text.optional(),
  sources: z.record(
    text,
    z.strictObject({
      url: text,
      /** The saved text's file name in `pages/`. */
      page: z.string().regex(/^[a-z0-9][a-z0-9-]*\.txt$/),
      readOn: text,
      savedBy: z.enum(['agent', 'editor']),
    }),
  ),
  facts: z.array(factSchema),
  suggestions: z
    .strictObject({
      ageRange: ageRangeSchema.optional(),
      amenities: z.array(text).optional(),
    })
    .default({}),
  /**
   * What the Editor told us, only ever added on their word. Clears the check that a page says a
   * place is closed, and the second AI pass takes it as true.
   */
  editorConfirmed: z.array(z.strictObject({ note: text, on: text })).default([]),
  /**
   * A cost or Age Range the Editor chose because no page states it, only ever added on their word.
   * It isn't judged, and the Listing's evidence says it was their decision.
   */
  editorDecided: z
    .strictObject({
      costTier: z.enum(['free', 'paid']).optional(),
      ageRange: ageRangeSchema.optional(),
      note: text,
      on: text,
    })
    .optional(),
  conflicts: z.array(z.strictObject({ field: text, note: text })).default([]),
})

/** `support.json`: what the separate AI pass decided, having seen only the page and the claim. */
export const supportSchema = z.array(
  z.strictObject({
    candidate: text,
    /** Exactly what was judged, so changing a fact makes its old verdict stop counting. */
    claim: text,
    supported: z.boolean(),
    reason: text,
  }),
)

export type Batch = z.infer<typeof batchSchema>
export type ResearchedListing = z.infer<typeof listingSchema>
export type Fact = z.infer<typeof factSchema>
export type Season = z.infer<typeof seasonSchema>
export type AgeRange = z.infer<typeof ageRangeSchema>
export type Verdict = z.infer<typeof supportSchema>[number]
