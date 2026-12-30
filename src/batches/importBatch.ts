import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
  type RequiredDataFromCollectionSlug,
} from 'payload'

import { allowedAmenityIds, idOf } from '../fields/classification'
import { dayOnly } from '../fields/lasVegasTime'
import { slugify } from '../fields/slug'
import type { Listing, Location } from '../payload-types'
import { checkBatch, type BatchInput } from './check'
import { factsByRule } from './claims'
import { ageText, costText, factLabels, factText, seasonText } from './display'
import type { Batch, Fact, ResearchedListing } from './format'
import { compareAddresses, identityOf, sameAs } from './identity'
import { isApproved, type Review } from './review'

type Evidence = NonNullable<Listing['evidence']>
type NewListing = Omit<RequiredDataFromCollectionSlug<'listings'>, 'locations' | 'organization'>
type NewLocation = Pick<Location, 'name' | 'address'> & { area: number }

export type PlannedListing = {
  candidate: string
  data: NewListing
  /** An existing Location's id, or the Location to create. A Service may have none. */
  location?: number | NewLocation
  /** An existing Organization's id, or the name of one to create. */
  organization?: number | string
}

export type ImportPlan = {
  create: PlannedListing[]
  skip: { candidate: string; reason: string }[]
}

const factOf = <F extends Fact['field']>({ facts }: ResearchedListing, field: F) =>
  facts.find((fact): fact is Extract<Fact, { field: F }> => fact.field === field)

/** Each fact's source and quote, and what the Editor or their rules filled in. */
const evidenceFor = (listing: ResearchedListing, batch: Batch): Evidence => {
  const { costTier, ageRange, splashPadSeason } = factsByRule(listing, batch)
  const decided = listing.editorDecided
  const rule = 'editor-decided' as const
  return [
    ...listing.facts.map((fact) => ({
      fact: factLabels[fact.field],
      value: factText(fact),
      quote: fact.quote,
      url: listing.sources[fact.source].url,
      readOn: dayOnly(listing.sources[fact.source].readOn),
    })),
    ...(decided?.costTier
      ? [{ fact: factLabels.costTier, value: costText(decided.costTier), rule }]
      : []),
    ...(decided?.ageRange
      ? [{ fact: factLabels.ageRange, value: ageText(decided.ageRange), rule }]
      : []),
    ...(costTier
      ? [{ fact: factLabels.costTier, value: 'Free', rule: 'free-unless-fee-stated' as const }]
      : []),
    ...(ageRange
      ? [
          {
            fact: factLabels.ageRange,
            value: ageText(ageRange),
            rule: 'all-ages-unless-stated' as const,
          },
        ]
      : []),
    ...(splashPadSeason
      ? [
          {
            fact: 'Splash pad season',
            value: seasonText(splashPadSeason),
            rule: 'splash-pad-season' as const,
          },
        ]
      : []),
  ]
}

/**
 * Where a Listing came from, and when it was read. With several sources it's the one read first,
 * so visitors are never told a fact is fresher than it is. On the same day, a website comes
 * before city data.
 */
const sourceFor = (
  listing: ResearchedListing,
  batch: Batch,
  sourceId: string,
): Listing['source'] => {
  const cited = new Set(listing.facts.map(({ source }) => source))
  const [first] = Object.entries(listing.sources)
    .filter(([id]) => cited.has(id))
    .map(([, { url, readOn }]) => ({
      url,
      readOn,
      cityData: Boolean(batch.sites[new URL(url).hostname]?.cityData),
    }))
    .sort((a, b) => a.readOn.localeCompare(b.readOn) || Number(a.cityData) - Number(b.cityData))
  return {
    kind: 'researched',
    sourceId,
    url: first.url,
    checkedOn: dayOnly(first.readOn),
    checkedAgainst: first.cityData ? 'city-data' : 'official-website',
  }
}

/** Our Areas, Categories and Amenities. Throws if the batch needs one the database lacks. */
const readReferences = async (payload: Payload) => {
  const everything = { pagination: false, locale: 'en' } as const
  const [areas, categories, amenities] = await Promise.all([
    payload.find({ collection: 'areas', depth: 0, ...everything }),
    payload.find({ collection: 'categories', depth: 1, ...everything }),
    payload.find({ collection: 'amenities', depth: 0, ...everything }),
  ])
  const bySlug = <T extends { slug: string }>(docs: T[], what: string, slug: string): T => {
    const doc = docs.find((d) => d.slug === slug)
    if (!doc) throw new Error(`The database has no ${what} "${slug}". Run pnpm seed:reference.`)
    return doc
  }
  return {
    areaId: (slug: string) => bySlug(areas.docs, 'Area', slug).id,
    categoriesFor: (slugs: string[]) =>
      slugs.map((slug) => bySlug(categories.docs, 'Category', slug)),
    amenityId: (name: string) => bySlug(amenities.docs, 'Amenity', slugify(name)).id,
  }
}

/** Every way the database's Places and Services can be recognised, drafts and live versions. */
const readExisting = async (payload: Payload, sourceIds: string[]) => {
  const read = (draft: boolean) =>
    payload.find({
      collection: 'listings',
      where: {
        or: [{ kind: { not_equals: 'event' } }, { 'source.sourceId': { in: sourceIds } }],
      },
      draft,
      depth: 1,
      locale: 'en',
      pagination: false,
    })
  const [stored, latest] = await Promise.all([read(false), read(true)])
  const listings = [...stored.docs, ...latest.docs]
  return {
    imported: new Set(listings.map(({ source }) => source.sourceId)),
    identities: listings
      .filter(({ kind }) => kind !== 'event')
      .flatMap((listing) => {
        const { title, slug, phone, website } = listing
        const addresses = (listing.locations ?? []).map((location) =>
          typeof location === 'object' ? location.address : undefined,
        )
        // The slug keeps the name a published Listing had first.
        return [title, slug].flatMap((name) =>
          (addresses.length ? addresses : [undefined]).map((address) => ({
            title: title || `Listing ${listing.id}`,
            identity: identityOf({ name: name ?? '', address, phone, website }),
          })),
        )
      }),
  }
}

/**
 * Works out what importing a batch would do. Reads the database and changes nothing.
 *
 * Only `ready` Listings are created, and higher-risk ones the Editor approved. One that was imported before is skipped, whatever the Editor
 * has done to it since, and so is one that looks like any Place or Service already there.
 */
export const planImport = async (
  payload: Payload,
  /** The batch folder's name, which with the candidate's name identifies each Listing. */
  batchName: string,
  input: BatchInput,
  /** The Editor's marks, which a higher-risk Listing can't be created without. */
  review: Review = {},
): Promise<ImportPlan> => {
  const { batch, listings } = input
  const results = checkBatch(input)
  const sourceIdOf = ({ candidate }: ResearchedListing) => `${batchName}/${candidate}`
  const references = await readReferences(payload)
  const existing = await readExisting(payload, listings.map(sourceIdOf))
  const everything = { depth: 0, pagination: false } as const
  const [{ docs: locations }, { docs: organizations }] = await Promise.all([
    payload.find({ collection: 'locations', ...everything }),
    payload.find({ collection: 'organizations', ...everything }),
  ])

  const plan: ImportPlan = { create: [], skip: [] }
  for (const [i, listing] of listings.entries()) {
    const { candidate, kind, website, description, editorDecided: decided } = listing
    const skip = (reason: string) => plan.skip.push({ candidate, reason })

    if (existing.imported.has(sourceIdOf(listing))) {
      skip('Already imported.')
      continue
    }
    const { problems } = results[i]
    const onlyHigherRisk = problems.every(({ code }) => code === 'higher-risk')
    if (problems.length && !(onlyHigherRisk && isApproved(listing, batch, review))) {
      const how = onlyHigherRisk ? ' In batch:review, mark everything right and leave no note.' : ''
      skip(`Needs you: ${problems.map(({ message }) => message).join(' ')}${how}`)
      continue
    }

    // With no other problems, a Listing always has a title, and a cost and Age Range: stated, decided or by rule.
    const title = factOf(listing, 'title')!.value
    const address = factOf(listing, 'address')?.value
    const phone = factOf(listing, 'phone')?.value
    const identity = identityOf({ name: title, address, phone, website })
    const duplicate = existing.identities
      .map((other) => ({ title: other.title, same: sameAs(identity, other.identity) }))
      .find(({ same }) => same)
    if (duplicate) {
      skip(`Has the same ${duplicate.same} as "${duplicate.title}", which is already there.`)
      continue
    }

    let location: PlannedListing['location']
    if (address) {
      const area = references.areaId(listing.area!)
      const at = (match: ReturnType<typeof compareAddresses>) =>
        locations.find((l) => compareAddresses(l.address, address) === match)
      const same = at('same')
      const unsure = same ? undefined : at('unsure')
      if (unsure) {
        skip(`Check whether "${address}" is the Location "${unsure.name}", ${unsure.address}.`)
        continue
      }
      if (same && idOf(same.area) !== area) {
        skip(`Its address is already the Location "${same.name}", in a different Area.`)
        continue
      }
      location = same?.id ?? { name: title, address, area }
    }

    const runBy = factOf(listing, 'organization')?.value
    const organization =
      runBy && (organizations.find(({ name }) => slugify(name) === slugify(runBy))?.id ?? runBy)

    const byRule = factsByRule(listing, batch)
    const categories = references.categoriesFor(listing.categories)
    const allowed = allowedAmenityIds(categories)
    const amenities = listing.facts.flatMap((fact) => {
      if (fact.field !== 'amenity') return []
      const amenity = references.amenityId(fact.value)
      if (!allowed.has(amenity)) {
        throw new Error(`Allow the Amenity "${fact.value}" in ${categories[0].name} first.`)
      }
      const usual = fact.value === 'Splash pad' ? byRule.splashPadSeason : undefined
      return [{ amenity, season: fact.season ?? usual }]
    })

    plan.create.push({
      candidate,
      location,
      organization,
      data: {
        kind,
        title,
        slug: slugify(title),
        description,
        categories: categories.map(idOf),
        ageRange: factOf(listing, 'ageRange')?.value ?? decided?.ageRange ?? byRule.ageRange!,
        costTier: factOf(listing, 'costTier')?.value ?? decided?.costTier ?? byRule.costTier!,
        priceNote: factOf(listing, 'priceNote')?.value,
        hours: factOf(listing, 'hours')?.value,
        schedule: factOf(listing, 'schedule')?.value,
        season: factOf(listing, 'season')?.value,
        amenities,
        website,
        phone,
        source: sourceFor(listing, batch, sourceIdOf(listing)),
        evidence: evidenceFor(listing, batch),
        _status: 'draft',
      },
    })
  }
  return plan
}

/** Creates a plan's Listings, Locations and Organizations, all of them or, if anything fails, none. */
export const runImport = async (payload: Payload, { create }: ImportPlan): Promise<void> => {
  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  // Several Listings can share an Organization that is new.
  const newOrganizations = new Map<string, number>()
  const organizationIdFor = async (organization: PlannedListing['organization']) => {
    if (typeof organization !== 'string') return organization
    const key = slugify(organization)
    const id =
      newOrganizations.get(key) ??
      (await payload.create({ collection: 'organizations', data: { name: organization }, req })).id
    newOrganizations.set(key, id)
    return id
  }
  try {
    for (const { candidate, data, location, organization } of create) {
      try {
        const locationId =
          typeof location === 'object'
            ? (await payload.create({ collection: 'locations', data: location, req })).id
            : location
        await payload.create({
          collection: 'listings',
          // Not `draft: true`, which skips validation: whatever is imported can be published.
          data: {
            ...data,
            locations: locationId === undefined ? [] : [locationId],
            organization: await organizationIdFor(organization),
          },
          locale: 'en',
          req,
        })
      } catch (error) {
        throw new Error(`Nothing was imported. ${candidate} failed.`, { cause: error })
      }
    }
    await commitTransaction(req)
  } catch (error) {
    await killTransaction(req)
    throw error
  }
}
