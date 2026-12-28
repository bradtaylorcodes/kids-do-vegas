import { oldestAge, youngestAge } from '../fields/listing'
import { slugify } from '../fields/slug'
import type { Candidate } from './candidates'
import { claimsOf, factName, factsByRule, type ByRule } from './claims'
import type { AgeRange, Batch, Fact, ResearchedListing, Season, Verdict } from './format'
import { siteProblem } from './sites'
import {
  approvedAmenities,
  areaSlugs,
  categorySlugs,
  higherRiskCategories,
  seasonalAmenities,
} from './vocabulary'

export type Problem = {
  /** Groups problems in the summary. */
  code:
    | 'not-chosen'
    | 'missing'
    | 'age-suggested'
    | 'invalid'
    | 'source'
    | 'quote'
    | 'copied'
    | 'closed'
    | 'conflict'
    | 'duplicate'
    | 'higher-risk'
    | 'no-season'
    | 'support-pending'
    | 'unsupported'
  message: string
}

export type CheckedListing = {
  candidate: string
  status: 'ready' | 'needs-you'
  /** Set by a rule the Editor approved, not quoted from a page. */
  byRule: ByRule
  problems: Problem[]
}

export type BatchInput = {
  batch: Batch
  candidates: Candidate[]
  listings: ResearchedListing[]
  /** Saved page text by file name. */
  pages: Map<string, string>
  verdicts: Verdict[]
  /** Today's date in Las Vegas, like "2026-12-27". */
  today: string
}

/** Text made comparable: one kind of space, quote mark and dash, and lowercase. */
const normalize = (value: string): string =>
  value
    .normalize('NFKC')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

const longestQuote = 300

/** This many words in a row shared with a page counts as copying it. */
const copiedWords = 10

const wordsOf = (value: string): string[] => normalize(value).match(/[\p{L}\p{N}']+/gu) ?? []

const copiesFrom = (description: string, page: string): string | undefined => {
  const words = wordsOf(description)
  const pageWords = ` ${wordsOf(page).join(' ')} `
  for (let i = 0; i + copiedWords <= words.length; i += 1) {
    const run = words.slice(i, i + copiedWords).join(' ')
    if (pageWords.includes(` ${run} `)) return run
  }
  return undefined
}

const closedNotice =
  /\b(?:(?:permanently|temporarily|currently|indefinitely) closed|closed (?:for|until|to the public|due to)|under construction|coming soon|opening soon)\b/i

const isDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

const isMonthAndDay = (month: number, day: number): boolean =>
  Number.isInteger(month) &&
  Number.isInteger(day) &&
  month >= 1 &&
  month <= 12 &&
  day >= 1 &&
  // Any leap year, so February 29 counts.
  day <= new Date(Date.UTC(2000, month, 0)).getUTCDate()

const isSeason = (season: Season): boolean =>
  isMonthAndDay(season.startMonth, season.startDay) && isMonthAndDay(season.endMonth, season.endDay)

const isAgeRange = ({ min, max }: AgeRange): boolean =>
  [min, max].every((age) => Number.isInteger(age) && age >= youngestAge && age <= oldestAge) &&
  min <= max

/** A US phone number's ten digits, or undefined if it isn't one. */
const phoneDigits = (value: string): string | undefined =>
  value
    .match(/^(?:\+?1[ .-]?)?\(?([2-9]\d{2})\)?[ .-]?([2-9]\d{2})[ .-]?(\d{4})$/)
    ?.slice(1)
    .join('')

/** A full address in the service area. The ZIP code can be left out, as some pages do. */
const addressFormat =
  /^(\d+[A-Z]?) [^,]+(?:, [^,]+)?, (?:Las Vegas|North Las Vegas|Henderson|Boulder City), NV(?: (89\d{3}))?$/i

/** Whether a fact's value has the right form and, where digits allow it, matches its quote. */
const checkValue = (fact: Fact, amenities: Set<string>): string | undefined => {
  switch (fact.field) {
    case 'phone': {
      const digits = phoneDigits(fact.value)
      if (!digits) return `"${fact.value}" isn't a US phone number.`
      return fact.quote.replace(/\D/g, '').includes(digits)
        ? undefined
        : `The quote doesn't contain the phone number ${fact.value}.`
    }
    case 'address': {
      const match = fact.value.match(addressFormat)
      if (!match) {
        return `"${fact.value}" isn't a full address like "1401 E Flamingo Rd, Las Vegas, NV 89119".`
      }
      const quoted = wordsOf(fact.quote)
      const absent = [match[1], match[2]].find(
        (part) => part && !quoted.includes(part.toLowerCase()),
      )
      return absent && `The quote doesn't contain ${absent} from the address.`
    }
    case 'ageRange':
      return isAgeRange(fact.value)
        ? undefined
        : `Ages must be whole months from ${youngestAge} to ${oldestAge}, youngest first.`
    case 'season':
      return isSeason(fact.value) ? undefined : 'The season has a date that does not exist.'
    case 'amenity':
      if (!amenities.has(fact.value)) {
        return `"${fact.value}" isn't an approved Amenity for these Categories. Move it to suggestions.`
      }
      return !fact.season || isSeason(fact.season)
        ? undefined
        : `The season of "${fact.value}" has a date that does not exist.`
    default:
      return undefined
  }
}

const checkSources = (
  { sources, editorConfirmed }: ResearchedListing,
  { batch, pages, today }: BatchInput,
): Problem[] => {
  const problems: Problem[] = []
  const add = (message: string) => problems.push({ code: 'source', message })
  for (const [id, source] of Object.entries(sources)) {
    const refusal = siteProblem(source.url, source.savedBy, batch)
    if (refusal) add(refusal)
    if (!isDate(source.readOn) || source.readOn > today) {
      add(`Source "${id}" needs the date it was read, not in the future.`)
    }
    const page = pages.get(source.page)
    if (!page?.trim()) add(`pages/${source.page} is missing or empty.`)
    else {
      const notice = editorConfirmed.length ? undefined : page.match(closedNotice)?.[0]
      if (notice) {
        problems.push({
          code: 'closed',
          message: `${source.url} says "${notice}". Check that this is open.`,
        })
      }
    }
  }
  return problems
}

const checkFacts = (listing: ResearchedListing, { batch, pages }: BatchInput): Problem[] => {
  const problems: Problem[] = []
  const { splashPadSeason } = factsByRule(listing, batch)
  const amenities = new Set(listing.categories.flatMap((slug) => approvedAmenities[slug] ?? []))
  const seen = new Set<string>()
  for (const fact of listing.facts) {
    const name = factName(fact)
    if (seen.has(name)) {
      problems.push({ code: 'invalid', message: `The ${name} is given more than once.` })
    }
    seen.add(name)

    const invalid = checkValue(fact, amenities)
    if (invalid) problems.push({ code: 'invalid', message: invalid })

    if (
      fact.field === 'amenity' &&
      !fact.season &&
      seasonalAmenities.has(fact.value) &&
      !(fact.value === 'Splash pad' && splashPadSeason)
    ) {
      const message = `The ${name} has no season, so the site would show it as open all year.`
      problems.push({ code: 'no-season', message })
    }

    const source = Object.hasOwn(listing.sources, fact.source)
      ? listing.sources[fact.source]
      : undefined
    if (!source) {
      problems.push({
        code: 'source',
        message: `The ${name} cites "${fact.source}", which isn't a source.`,
      })
      continue
    }
    const page = pages.get(source.page)
    if (fact.quote.length > longestQuote) {
      problems.push({
        code: 'quote',
        message: `The ${name}'s quote is over ${longestQuote} characters.`,
      })
    } else if (page?.trim() && !normalize(page).includes(normalize(fact.quote))) {
      problems.push({
        code: 'quote',
        message: `The ${name}'s quote isn't on its page: "${fact.quote}"`,
      })
    }
  }
  return problems
}

const checkDetails = (listing: ResearchedListing, input: BatchInput): Problem[] => {
  const problems: Problem[] = []
  const add = (code: Problem['code'], message: string) => problems.push({ code, message })
  const has = (field: Fact['field']) => listing.facts.some((fact) => fact.field === field)

  if (!listing.categories.length) add('missing', 'No Category.')
  for (const slug of listing.categories) {
    if (!categorySlugs.has(slug)) add('invalid', `"${slug}" isn't one of our Categories.`)
    if (higherRiskCategories.has(slug)) {
      add('higher-risk', `The Editor checks every ${slug} Listing.`)
    }
  }

  if (!has('title')) add('missing', 'No title.')
  const byRule = factsByRule(listing, input.batch)
  if (!has('costTier') && !byRule.costTier) add('missing', 'No cost.')
  if (listing.kind === 'place' && !has('address')) add('missing', 'No address.')
  if (!has('ageRange') && !byRule.ageRange) {
    const { ageRange } = listing.suggestions
    if (!ageRange) add('missing', 'No Age Range.')
    else if (!isAgeRange(ageRange)) add('invalid', 'The suggested Age Range is invalid.')
    else add('age-suggested', 'The Age Range is only a suggestion.')
  }

  if (listing.kind === 'place' ? has('schedule') : has('hours') || has('season') || has('amenity'))
    add('invalid', `A ${listing.kind} can't have one of its facts. Check its kind.`)

  // The Area is decided from the address, not quoted, so it must be the one the Editor approved.
  const candidate = input.candidates.find(({ name }) => name === listing.candidate)
  if (listing.area && !areaSlugs.has(listing.area)) {
    add('invalid', `"${listing.area}" isn't one of our Areas.`)
  } else if (!listing.area) {
    if (has('address')) add('missing', 'No Area.')
  } else if (candidate && slugify(candidate.area) !== listing.area) {
    add('conflict', `The Area is ${listing.area}, but the candidate list says ${candidate.area}.`)
  }
  if (candidate?.decision !== 'trial') {
    add('not-chosen', `"${listing.candidate}" isn't marked trial in candidates.csv.`)
  }

  const { website } = listing
  if (
    website &&
    !Object.values(listing.sources).some(
      ({ url, page }) => url === website || input.pages.get(page)?.includes(website),
    )
  ) {
    add('source', 'The website must be one of the sources, or given on their pages.')
  }
  if (listing.description) {
    for (const { page } of Object.values(listing.sources)) {
      const copied = copiesFrom(listing.description, input.pages.get(page) ?? '')
      if (copied) add('copied', `The description copies pages/${page}: "${copied}"`)
    }
  }
  for (const { field, note } of listing.conflicts) add('conflict', `${field}: ${note}`)
  return problems
}

const checkSupport = (listing: ResearchedListing, { batch, verdicts }: BatchInput): Problem[] =>
  claimsOf(listing, batch).flatMap(({ name, claim }): Problem[] => {
    const found = verdicts.filter((v) => v.candidate === listing.candidate && v.claim === claim)
    if (!found.length) {
      return [{ code: 'support-pending', message: `The ${name} hasn't had its second check.` }]
    }
    // If it was judged more than once, any doubt counts.
    const refusal = found.find(({ supported }) => !supported)
    return refusal
      ? [{ code: 'unsupported', message: `The ${name} may be wrong: ${refusal.reason}` }]
      : []
  })

const streetWords: Record<string, string> = {
  avenue: 'ave',
  boulevard: 'blvd',
  circle: 'cir',
  court: 'ct',
  drive: 'dr',
  east: 'e',
  highway: 'hwy',
  lane: 'ln',
  north: 'n',
  parkway: 'pkwy',
  place: 'pl',
  road: 'rd',
  south: 's',
  street: 'st',
  west: 'w',
}

/** What identifies a Listing, in a form that ignores how it was written. */
const identityOf = (listing: ResearchedListing) => {
  const value = (field: 'address' | 'phone' | 'title') =>
    listing.facts.find((fact) => fact.field === field)?.value as string | undefined
  const street = value('address')?.split(',')[0]
  return {
    // Without a bracketed note: "Willows Park (Summerlin)" is "Willows Park".
    name: slugify((value('title') ?? listing.candidate).replace(/\(.*?\)/g, '')),
    street:
      street &&
      wordsOf(street)
        .map((word) => streetWords[word] ?? word)
        .join(' '),
    phone: phoneDigits(value('phone') ?? ''),
    website: listing.website?.replace(/\/$/, '').toLowerCase(),
  }
}

type Identity = ReturnType<typeof identityOf>

/** Why two Listings look like the same one, or undefined if they don't. */
const sameAs = (a: Identity, b: Identity): string | undefined => {
  if (a.name === b.name) return 'name'
  if (a.street && a.street === b.street) return 'address'
  if (a.website && a.website === b.website) return 'website'
  // One department's phone number covers all its parks, so it only counts with a similar name.
  const similar = a.name.includes(b.name) || b.name.includes(a.name)
  return a.phone && a.phone === b.phone && similar ? 'phone and a similar name' : undefined
}

/** Runs every automatic check on a batch and sorts its Listings into ready or needs you. */
export const checkBatch = (input: BatchInput): CheckedListing[] => {
  const identities = input.listings.map(identityOf)
  return input.listings.map((listing, i) => {
    const problems = [
      ...checkDetails(listing, input),
      ...checkSources(listing, input),
      ...checkFacts(listing, input),
      ...checkSupport(listing, input),
      ...identities.flatMap((other, j): Problem[] => {
        const same = i === j ? undefined : sameAs(identities[i], other)
        const message = `Has the same ${same} as ${input.listings[j].candidate}.`
        return same ? [{ code: 'duplicate', message }] : []
      }),
    ]
    return {
      candidate: listing.candidate,
      status: problems.length ? 'needs-you' : 'ready',
      byRule: factsByRule(listing, input.batch),
      problems,
    }
  })
}
