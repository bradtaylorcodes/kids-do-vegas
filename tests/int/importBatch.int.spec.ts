import config from '@payload-config'
import { GRAPHQL_POST, REST_GET, REST_PATCH } from '@payloadcms/next/routes'
import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BatchInput } from '../../src/batches/check'
import { claimsOf } from '../../src/batches/claims'
import type { Batch, Fact, ResearchedListing } from '../../src/batches/format'
import { planImport, runImport } from '../../src/batches/importBatch'
import { reviewItems, type Review } from '../../src/batches/review'
import { getListingDetail } from '../../src/data/details'
import { markVerifiedToday } from '../../src/fields/lastVerified'
import type { Listing } from '../../src/payload-types'
import { seedReference } from '../../src/seed/reference'
import { clearFakeTranslations, fakeTranslations } from '../../src/translation/fakeTranslator'
import { clearCollection, getTestPayload } from '../helpers/payload'

let payload: Payload

const website = 'https://parks.example.gov/oak'
const cityData = 'https://data.example.gov/parks?name=OAK'
const summer = { startMonth: 5, startDay: 1, endMonth: 9, endDay: 30 }
const quote = 'Oak Park, 100 N Oak St, 89101. Playground and splash pad.'

const batch: Batch = {
  freeUnlessFeeStated: true,
  allAgesUnlessStated: true,
  splashPadSeason: summer,
  sites: {
    'parks.example.gov': { savedBy: 'agent', rules: 'Allowed.' },
    'data.example.gov': { savedBy: 'agent', rules: 'Allowed.', cityData: true },
  },
}

/** A park whose every fact quotes the same page. */
const park = (
  name = 'Oak Park',
  street = '100 N Oak St',
  changes: Partial<ResearchedListing> = {},
): ResearchedListing => ({
  candidate: name,
  kind: 'place',
  categories: ['parks-playgrounds'],
  area: 'henderson',
  description: 'A small park with a playground and summer water play.',
  sources: { city: { url: website, page: 'oak.txt', readOn: '2026-12-20', savedBy: 'agent' } },
  facts: [
    { field: 'title', value: name, source: 'city', quote },
    { field: 'address', value: `${street}, Henderson, NV`, source: 'city', quote },
    { field: 'amenity', value: 'Playground', source: 'city', quote },
    { field: 'amenity', value: 'Splash pad', source: 'city', quote },
  ],
  suggestions: {},
  editorConfirmed: [],
  conflicts: [],
  ...changes,
})

const inputFor = (listings: ResearchedListing[]): BatchInput => ({
  batch,
  candidates: listings.map(({ candidate }) => ({
    decision: 'trial',
    name: candidate,
    area: 'Henderson',
  })),
  listings,
  // Street numbers in the quote are checked, so the page and quote cover the numbers tests use.
  pages: new Map([['oak.txt', quote]]),
  verdicts: listings.flatMap((listing) =>
    claimsOf(listing, batch).map(({ claim }) => ({
      candidate: listing.candidate,
      claim,
      supported: true,
      reason: 'Stated.',
    })),
  ),
  today: '2026-12-27',
})

const plan = (listings: ResearchedListing[]) => planImport(payload, 'trial', inputFor(listings))
const importParks = async (...listings: ResearchedListing[]) =>
  runImport(payload, await plan(listings))

/** Only what was imported: other test files can leave versions of Events they deleted. */
const drafts = async () => {
  const { docs } = await payload.find({
    collection: 'listings',
    where: { 'source.kind': { equals: 'researched' } },
    draft: true,
    depth: 1,
    pagination: false,
  })
  return docs
}
const onlyDraft = async () => {
  const docs = await drafts()
  expect(docs).toHaveLength(1)
  return docs[0]
}

const clearAll = async () => {
  for (const collection of [
    'payload-jobs',
    'translation-cache',
    'listings',
    'organizations',
    'locations',
    'categories',
    'amenities',
    'areas',
    'users',
  ] as const)
    await clearCollection(payload, collection)
}

beforeAll(async () => {
  payload = await getTestPayload()
})
afterAll(async () => {
  await clearAll()
  await payload.destroy()
})
beforeEach(async () => {
  await clearAll()
  clearFakeTranslations()
  await seedReference(payload)
})

describe('importing a batch', () => {
  it('creates a ready Listing as a draft with its Location, evidence and rules', async () => {
    await importParks(park())

    const listing = await onlyDraft()
    expect(listing).toMatchObject({
      _status: 'draft',
      title: 'Oak Park',
      slug: 'oak-park',
      kind: 'place',
      costTier: 'free',
      ageRange: { min: 0, max: 227 },
      directories: 'outings',
      translationStatus: 'not-translated',
      lastVerified: null,
      source: {
        kind: 'researched',
        sourceId: 'trial/Oak Park',
        url: website,
        checkedOn: '2026-12-20T12:00:00.000Z',
        checkedAgainst: 'official-website',
      },
      locations: [{ name: 'Oak Park', address: '100 N Oak St, Henderson, NV' }],
    })
    expect(listing.amenities).toMatchObject([
      { amenity: { name: 'Playground' }, season: { startMonth: null } },
      { amenity: { name: 'Splash pad' }, season: summer },
    ])
    expect(listing.evidence).toMatchObject([
      { fact: 'Name', value: 'Oak Park', quote, url: website, readOn: '2026-12-20T12:00:00.000Z' },
      { fact: 'Address', quote },
      { fact: 'Amenity', value: 'Playground', quote },
      { fact: 'Amenity', value: 'Splash pad', quote },
      { fact: 'Cost', value: 'Free', rule: 'free-unless-fee-stated', quote: null, url: null },
      { fact: 'Ages', value: '0–18', rule: 'all-ages-unless-stated', quote: null },
      { fact: 'Splash pad season', rule: 'splash-pad-season', quote: null },
    ])
  })

  it('uses the earliest date read, and says when the facts are from city data', async () => {
    const source = { page: 'oak.txt', savedBy: 'agent' } as const
    await importParks(
      park('Oak Park', '100 N Oak St', {
        sources: {
          city: { ...source, url: cityData, readOn: '2026-12-22' },
          other: { ...source, url: `${cityData}2`, readOn: '2026-12-21' },
          unused: { ...source, url: website, readOn: '2026-12-01' },
        },
        facts: park().facts.map((fact, i) => (i ? fact : { ...fact, source: 'other' })),
      }),
    )

    expect((await onlyDraft()).source).toMatchObject({
      checkedOn: '2026-12-21T12:00:00.000Z',
      checkedAgainst: 'city-data',
    })
  })

  it('takes the date, link and kind of source from the same page when they differ', async () => {
    const source = { page: 'oak.txt', savedBy: 'agent' } as const
    await importParks(
      park('Oak Park', '100 N Oak St', {
        sources: {
          city: { ...source, url: website, readOn: '2026-12-22' },
          data: { ...source, url: cityData, readOn: '2026-12-20' },
        },
        facts: park().facts.map((fact, i) => (i ? fact : { ...fact, source: 'data' })),
      }),
    )

    expect((await onlyDraft()).source).toMatchObject({
      url: cityData,
      checkedOn: '2026-12-20T12:00:00.000Z',
      checkedAgainst: 'city-data',
    })
  })

  it('creates neither of two files for the same candidate', async () => {
    const other = { ...park('Elm Park', '5 Elm St'), candidate: 'Oak Park', website: undefined }
    const input = inputFor([park(), other])
    input.pages = new Map([['oak.txt', `${quote} 5 Elm St`]])
    const { create, skip } = await planImport(payload, 'trial', input)

    expect(create).toEqual([])
    expect(skip.map(({ reason }) => reason)).toEqual([
      expect.stringContaining('same candidate'),
      expect.stringContaining('same candidate'),
    ])
  })

  it('links each Listing to its Organization, creating one only if it is new', async () => {
    const runBy = (name: string, street: string, organization: string) =>
      park(name, street, {
        facts: [
          ...park(name, street).facts,
          { field: 'organization', value: organization, source: 'city', quote },
        ],
      })
    const existing = await payload.create({
      collection: 'organizations',
      data: { name: 'Henderson Parks' },
    })
    const input = inputFor([
      runBy('Oak Park', '100 N Oak St', 'Henderson parks'),
      runBy('Elm Park', '5 Elm St', 'Friends of the Parks'),
      runBy('Ash Park', '6 Ash St', 'Friends of the Parks'),
    ])
    input.pages = new Map([['oak.txt', `${quote} 5 Elm St 6 Ash St`]])
    input.listings.forEach(({ facts }, i) => {
      if (i) facts[1].quote = `${quote} 5 Elm St 6 Ash St`
    })
    input.verdicts = inputFor(input.listings).verdicts
    await runImport(payload, await planImport(payload, 'trial', input))

    const { docs } = await payload.find({ collection: 'organizations', sort: 'name' })
    expect(docs.map(({ name }) => name)).toEqual(['Friends of the Parks', 'Henderson Parks'])
    const linked = (await drafts()).map(({ title, organization }) => [title, organization])
    expect(Object.fromEntries(linked)).toMatchObject({
      'Oak Park': { id: existing.id },
      'Elm Park': { id: docs[0].id },
      'Ash Park': { id: docs[0].id },
    })
  })

  it('skips a Listing that needs the Editor', async () => {
    const conflicts = [{ field: 'hours', note: 'The pages disagree.' }]
    const { create, skip } = await plan([park('Oak Park', '100 N Oak St', { conflicts })])

    expect(create).toEqual([])
    expect(skip).toEqual([
      { candidate: 'Oak Park', reason: expect.stringContaining('The pages disagree.') },
    ])
  })

  describe('a higher-risk Listing', () => {
    const clinic = (changes: Partial<ResearchedListing> = {}) =>
      park('Oak Clinic', '100 N Oak St', {
        categories: ['healthcare'],
        description: 'A clinic for children.',
        facts: [
          { field: 'title', value: 'Oak Clinic', source: 'city', quote },
          { field: 'address', value: '100 N Oak St, Henderson, NV', source: 'city', quote },
          { field: 'costTier', value: 'free', source: 'city', quote },
          { field: 'ageRange', value: { min: 0, max: 227 }, source: 'city', quote },
        ],
        ...changes,
      })
    /** The Editor's review, with every item marked right. */
    const reviewOf = (listing: ResearchedListing): Review => ({
      [listing.candidate]: {
        seconds: 60,
        note: '',
        marks: Object.fromEntries(
          reviewItems(listing, batch).map(({ id }) => [id, { mark: 'right' as const }]),
        ),
      },
    })
    const planReviewed = (listing: ResearchedListing, review?: Review) =>
      planImport(payload, 'trial', inputFor([listing]), review)

    it('is created as a draft once the Editor marks everything right', async () => {
      const listing = clinic()
      await runImport(payload, await planReviewed(listing, reviewOf(listing)))

      expect(await onlyDraft()).toMatchObject({ title: 'Oak Clinic', _status: 'draft' })
    })

    it('takes a cost and ages the Editor decided, and records whose decision it was', async () => {
      const listing = clinic({
        facts: clinic().facts.slice(0, 2),
        editorDecided: {
          costTier: 'free',
          ageRange: { min: 0, max: 227 },
          note: 'No page says. We will correct it if someone reports it.',
          on: '2026-12-27',
        },
      })
      await runImport(payload, await planReviewed(listing, reviewOf(listing)))

      const { costTier, ageRange, evidence } = await onlyDraft()
      expect({ costTier, ageRange }).toEqual({ costTier: 'free', ageRange: { min: 0, max: 227 } })
      expect(evidence?.slice(2)).toMatchObject([
        { fact: 'Cost', value: 'Free', rule: 'editor-decided', quote: null, url: null },
        { fact: 'Ages', value: '0–18', rule: 'editor-decided', quote: null, url: null },
      ])
    })

    it('is skipped until everything is marked right, with nothing left to fix', async () => {
      const listing = clinic()
      const { marks, ...rest } = reviewOf(listing)['Oak Clinic']
      const [first, ...others] = Object.entries(marks)
      const withMarks = (entries: typeof others): Review => ({
        'Oak Clinic': { ...rest, marks: Object.fromEntries(entries) },
      })
      const changed = clinic({ description: 'A clinic for teens.' })
      const conflicted = clinic({ conflicts: [{ field: 'hours', note: 'The pages disagree.' }] })

      const plans = [
        await planReviewed(listing),
        await planReviewed(listing, withMarks(others)),
        await planReviewed(listing, withMarks([[first[0], { mark: 'wrong' }], ...others])),
        await planReviewed(changed, reviewOf(listing)),
        await planReviewed(listing, { 'Oak Clinic': { ...rest, marks, note: 'Add the fee.' } }),
        await planReviewed(conflicted, reviewOf(conflicted)),
      ]
      expect(plans.map(({ create }) => create)).toEqual(plans.map(() => []))
    })
  })

  it('leaves out what Payload would refuse, which would stop the whole import', async () => {
    const input = inputFor([park('Oak Park', '100 N Oak St', { website: 'parks.example.gov/oak' })])
    input.batch = { ...batch, splashPadSeason: { ...summer, endDay: 31 } }
    input.pages = new Map([['oak.txt', `${quote} ${website}`]])
    const { create, skip } = await planImport(payload, 'trial', input)

    expect(create).toEqual([])
    expect(skip[0].reason).toContain("isn't a full web address")
    expect(skip[0].reason).toContain('splash pad season has a date that does not exist')
  })

  it('changes nothing when run again, even after the Editor renamed and moved it', async () => {
    await importParks(park())
    const { id, locations } = await onlyDraft()
    await payload.update({
      collection: 'listings',
      id,
      data: { title: 'Acorn Park', costTier: 'paid', _status: 'published' },
    })
    await payload.update({
      collection: 'locations',
      id: (locations![0] as { id: number }).id,
      data: { address: '5 Elm St, Henderson, NV 89002' },
    })
    const before = await onlyDraft()

    const again = await plan([park()])
    expect(again).toEqual({
      create: [],
      skip: [{ candidate: 'Oak Park', reason: 'Already imported.' }],
    })
    await runImport(payload, again)
    expect(await onlyDraft()).toEqual(before)
  })

  it.each([
    ['name', { title: 'Oak Park' }, '9 Elm St, Henderson, NV 89002'],
    ['address', { title: 'Acorn Park' }, '100 North Oak Street, Henderson, NV 89002'],
  ])('skips a likely duplicate by %s, even a draft', async (same, data, address) => {
    const { id: area } = (await payload.find({ collection: 'areas', limit: 1 })).docs[0]
    const { id: categoryId } = (
      await payload.find({
        collection: 'categories',
        where: { slug: { equals: 'parks-playgrounds' } },
      })
    ).docs[0]
    const location = await payload.create({
      collection: 'locations',
      data: { name: 'Somewhere', address, area },
    })
    await payload.create({
      collection: 'listings',
      draft: true,
      data: {
        ...data,
        kind: 'place',
        categories: [categoryId],
        locations: [location.id],
      } as Listing,
    })

    expect(await plan([park()])).toEqual({
      create: [],
      skip: [
        {
          candidate: 'Oak Park',
          reason: `Has the same ${same} as "${data.title}", which is already there.`,
        },
      ],
    })
  })

  describe('when a Location is already at the street address', () => {
    const importNextTo = async (existing: string, address: string) => {
      const [henderson] = (
        await payload.find({ collection: 'areas', where: { slug: { equals: 'henderson' } } })
      ).docs
      const { id } = await payload.create({
        collection: 'locations',
        data: { name: 'Oak Pavilion', address: existing, area: henderson.id },
      })
      const addressQuote = `Oak Park, ${address}`
      const oak = park()
      oak.facts[1] = { field: 'address', value: address, source: 'city', quote: addressQuote }
      const input = inputFor([oak])
      input.pages = new Map([['oak.txt', `${quote} ${addressQuote}`]])
      return { id, ...(await planImport(payload, 'trial', input)) }
    }

    it.each([
      ['100 North Oak Street, Henderson, NV 89002', '100 N Oak St, Henderson, NV'],
      ['100 N Oak St, Suite 2, Henderson, NV', '100 N Oak St, Ste 2, Henderson, NV 89002'],
    ])('uses %s for %s', async (existing, address) => {
      const { id, create } = await importNextTo(existing, address)
      expect(create).toMatchObject([{ location: id }])
    })

    it('creates another Location for a different suite', async () => {
      const address = '100 N Oak St, Suite 4, Henderson, NV 89002'
      const { create } = await importNextTo('100 N Oak St, Suite 2, Henderson, NV 89002', address)
      expect(create).toMatchObject([{ location: { address } }])
    })

    it.each([
      ['100 N Oak St, Henderson, NV 89002', '100 N Oak St, Henderson, NV 89011'],
      ['100 N Oak St, Suite 2, Henderson, NV 89002', '100 N Oak St, Henderson, NV 89002'],
    ])('leaves it to the Editor when %s may not be %s', async (existing, address) => {
      const { create, skip } = await importNextTo(existing, address)
      expect(create).toEqual([])
      expect(skip).toMatchObject([{ reason: expect.stringContaining('Oak Pavilion') }])
    })
  })

  it('imports nothing if one Listing fails', async () => {
    const good = await plan([park()])
    const bad = { ...good.create[0], candidate: 'Bad Park' }
    bad.data = { ...bad.data, slug: 'bad-park', ageRange: { min: 5, max: 1 } }

    await expect(runImport(payload, { create: [good.create[0], bad], skip: [] })).rejects.toThrow(
      'Nothing was imported. Bad Park failed.',
    )
    expect(await drafts()).toEqual([])
    expect((await payload.count({ collection: 'locations' })).totalDocs).toBe(0)
  })

  it('needs its Amenities to be in the database', async () => {
    await clearCollection(payload, 'categories')
    await clearCollection(payload, 'amenities')
    await payload.create({
      collection: 'categories',
      data: { name: 'Parks', slug: 'parks-playgrounds', directories: 'outings' },
    })
    await expect(plan([park()])).rejects.toThrow('no Amenity "playground"')
  })
})

/** Calls the site's own API route, as a browser would. */
const api = async (path: string, headers: Record<string, string> = {}) => {
  const [slugPath] = path.split('?')
  const response = await REST_GET(config)(
    new Request(`http://localhost/api/${path}`, { headers }),
    {
      params: Promise.resolve({ slug: slugPath.split('/') }),
    },
  )
  return { status: response.status, body: await response.text() }
}

const editorHeaders = async () => {
  const credentials = { email: 'editor@example.com', password: 'a-long-password' }
  await payload.create({ collection: 'users', data: { ...credentials, role: 'editor' } })
  const { token } = await payload.login({ collection: 'users', data: credentials })
  return { Authorization: `JWT ${token}` }
}

const publishAll = () =>
  payload.update({
    collection: 'listings',
    where: { _status: { equals: 'draft' } },
    data: { _status: 'published' },
    draft: true,
    locale: 'en',
  })

describe('evidence', () => {
  it('is never in the public API, and can’t be found through filters or sorting', async () => {
    await importParks(park())
    await publishAll()
    const { id } = await onlyDraft()

    for (const path of [
      `listings/${id}`,
      'listings',
      'listings?draft=true&depth=5',
      `listings/${id}?select[evidence]=true`,
    ]) {
      const { status, body } = await api(path)
      expect(status, path).toBe(200)
      expect(body, path).toContain('100 N Oak St')
      // Payload may leave an empty list, but never a fact.
      expect(body, path).not.toContain('"evidence":[{')
      expect(body, path).not.toContain('free-unless-fee-stated')
      expect(body, path).not.toContain(quote)
    }
    for (const path of [
      'listings/versions',
      `listings/versions?where[parent][equals]=${id}`,
      'listings?where[evidence.quote][contains]=Oak',
      'listings?sort=evidence.quote',
    ]) {
      const { status, body } = await api(path)
      expect(status, path).toBeGreaterThanOrEqual(400)
      expect(body, path).not.toContain(quote)
    }
  })

  it('is not in the public GraphQL API', async () => {
    await importParks(park())
    await publishAll()

    const query = '{ Listings { docs { title evidence { quote } } } }'
    const response = await GRAPHQL_POST(config)(
      new Request('http://localhost/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      }),
    )
    const body = await response.text()
    expect(body).toContain('"title":"Oak Park"')
    expect(body).not.toContain(quote)
  })

  it('is there for the Editor, whose saves keep it as it was', async () => {
    await importParks(park())
    const { id, evidence } = await onlyDraft()
    const headers = await editorHeaders()

    expect((await api(`listings/${id}?draft=true`, headers)).body).toContain(quote)
    expect((await api('listings/versions', headers)).body).toContain(quote)

    const response = await REST_PATCH(config)(
      new Request(`http://localhost/api/listings/${id}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '702-555-0100', evidence: [], _status: 'published' }),
      }),
      { params: Promise.resolve({ slug: ['listings', String(id)] }) },
    )
    expect(response.status).toBe(200)
    const saved = await onlyDraft()
    expect(saved).toMatchObject({ phone: '702-555-0100', _status: 'published' })
    expect(saved.evidence?.map(({ quote }) => quote)).toEqual(evidence?.map(({ quote }) => quote))
  })
})

describe('after the import', () => {
  it('shows visitors the checked date, and Last Verified only once a person checks it', async () => {
    await importParks(park())
    await publishAll()
    const { id } = await onlyDraft()

    expect(await getListingDetail('place', 'oak-park', 'en')).toMatchObject({
      lastVerified: null,
      checked: { on: '2026-12-20T12:00:00.000Z', cityData: false },
    })

    await markVerifiedToday({ payload, collection: 'listings', id })
    const verified = await getListingDetail('place', 'oak-park', 'en')
    expect(verified?.lastVerified).toBeTruthy()
    expect(verified?.checked?.on).toBe('2026-12-20T12:00:00.000Z')
  })

  it('publishes a whole batch at once, and queues a Spanish translation for each', async () => {
    const parks = Array.from({ length: 30 }, (_, i) => {
      const name = `Park ${String.fromCharCode(65 + (i % 26))}${i}`
      const page = `${name}, ${100 + i} N Oak St. Playground and splash pad.`
      const facts = park(name, `${100 + i} N Oak St`).facts.map((f): Fact => ({
        ...f,
        quote: page,
      }))
      return park(name, `${100 + i} N Oak St`, { facts })
    })
    const input = inputFor(parks)
    input.pages = new Map([['oak.txt', parks.map(({ facts }) => facts[0].quote).join('\n')]])
    await runImport(payload, await planImport(payload, 'trial', input))
    expect((await payload.count({ collection: 'payload-jobs' })).totalDocs).toBe(0)

    const { docs, errors } = await publishAll()

    expect(errors).toEqual([])
    expect(docs).toHaveLength(30)
    expect((await payload.count({ collection: 'payload-jobs' })).totalDocs).toBe(30)
    await payload.jobs.run({ limit: 30 })
    expect(fakeTranslations()).toHaveLength(30)
    expect((await drafts()).every((l) => l.translationStatus === 'automatic')).toBe(true)
  })
})
