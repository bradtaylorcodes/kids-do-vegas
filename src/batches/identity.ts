import { slugify } from '../fields/slug'

/** Text made comparable: one kind of space, quote mark and dash, and lowercase. */
export const normalize = (value: string): string =>
  value
    .normalize('NFKC')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

export const wordsOf = (value: string): string[] => normalize(value).match(/[\p{L}\p{N}']+/gu) ?? []

/** A US phone number's ten digits, or undefined if it isn't one. */
export const phoneDigits = (value: string): string | undefined =>
  value
    .match(/^(?:\+?1[ .-]?)?\(?([2-9]\d{2})\)?[ .-]?([2-9]\d{2})[ .-]?(\d{4})$/)
    ?.slice(1)
    .join('')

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

/** "Suite 2", "Ste. 2" or "#2" at the end of a street, or in a part of its own. */
const unitFormat = /(?:^|\s)(?:(?:suite|ste|unit|apt)\b\.?\s*#?|#)\s*([a-z0-9-]+)\s*$/i

/** The street part of an address, however it was abbreviated and without any suite. */
const streetOf = (address: string): string =>
  wordsOf(address.split(',')[0].replace(unitFormat, ''))
    .map((word) => streetWords[word] ?? word)
    .join(' ')

/** An address like "100 N Oak St, Suite 2, Henderson, NV 89002" in comparable parts. */
const addressParts = (address: string) => {
  const parts = address.split(',')
  // The suite can end the street or be its own part, which may also name a building.
  const inStreet = parts[0].match(unitFormat)?.[1] ?? ''
  const unit = `${inStreet} ${parts.slice(1, -2).join(' ').replace(unitFormat, ' $1')}`
  return {
    streetAndCity: `${streetOf(address)}, ${normalize(parts.at(-2) ?? '')}`,
    unit: normalize(unit),
    zip: address.match(/\b(\d{5})(?:-\d{4})?\s*$/)?.[1],
  }
}

/**
 * Whether two addresses are the same place. It's "unsure" when only one has a suite, or when the
 * ZIP codes disagree. A missing ZIP code is fine.
 */
export const compareAddresses = (a: string, b: string): 'same' | 'different' | 'unsure' => {
  const [one, other] = [addressParts(a), addressParts(b)]
  if (one.streetAndCity !== other.streetAndCity) return 'different'
  if (one.unit && other.unit && one.unit !== other.unit) return 'different'
  const zipsDisagree = one.zip && other.zip && one.zip !== other.zip
  return one.unit === other.unit && !zipsDisagree ? 'same' : 'unsure'
}

export type Identity = { name: string; street?: string; phone?: string; website?: string }

/** What identifies a Listing, in a form that ignores how it was written. */
export const identityOf = ({
  name,
  address,
  phone,
  website,
}: {
  name: string
  address?: string | null
  phone?: string | null
  website?: string | null
}): Identity => ({
  // Without a bracketed note: "Willows Park (Summerlin)" is "Willows Park".
  name: slugify(name.replace(/\(.*?\)/g, '')),
  street: address ? streetOf(address) : undefined,
  phone: phoneDigits(phone ?? ''),
  website: website?.replace(/\/$/, '').toLowerCase(),
})

/** Why two Listings look like the same one, or undefined if they don't. */
export const sameAs = (a: Identity, b: Identity): string | undefined => {
  if (a.name && a.name === b.name) return 'name'
  if (a.street && a.street === b.street) return 'address'
  if (a.website && a.website === b.website) return 'website'
  // One department's phone number covers all its parks, so it only counts with a similar name.
  const similar = a.name.includes(b.name) || b.name.includes(a.name)
  return a.phone && a.phone === b.phone && similar ? 'phone and a similar name' : undefined
}
