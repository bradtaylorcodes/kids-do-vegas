import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { readCandidates } from '../../src/batches/candidates'
import { checkBatch, type BatchInput } from '../../src/batches/check'
import { claimsOf, factClaim } from '../../src/batches/claims'
import type { Batch, Fact, ResearchedListing } from '../../src/batches/format'
import { ageText } from '../../src/batches/display'
import { compareAddresses, identityOf, sameAs } from '../../src/batches/identity'
import { dataText, pageText } from '../../src/batches/pageText'
import { readBatch } from '../../src/batches/readBatch'
import { filledByRule, reviewData, reviewItems, scoreTrial } from '../../src/batches/review'
import { judgeBatch } from '../../src/batches/support'

const url = 'https://parks.example.gov/oak'
const page = `Oak Park
100 N Oak Street
Las Vegas, NV 89101
(702) 555-0100
Free entry for ages 0–17. It’s got a shaded   playground
and a splash pad, open May 1 to September 30.
Families can enjoy a wide range of fun activities here all through the year.`

const facts = (): Fact[] => [
  { field: 'title', value: 'Oak Park', source: 'city', quote: 'Oak Park' },
  {
    field: 'address',
    value: '100 N Oak St, Las Vegas, NV 89101',
    source: 'city',
    quote: '100 N Oak Street Las Vegas, NV 89101',
  },
  { field: 'phone', value: '702-555-0100', source: 'city', quote: '(702) 555-0100' },
  { field: 'costTier', value: 'free', source: 'city', quote: 'Free entry' },
  { field: 'ageRange', value: { min: 0, max: 215 }, source: 'city', quote: 'for ages 0-17' },
  { field: 'amenity', value: 'Playground', source: 'city', quote: "It's got a shaded playground" },
  {
    field: 'amenity',
    value: 'Splash pad',
    season: { startMonth: 5, startDay: 1, endMonth: 9, endDay: 30 },
    source: 'city',
    quote: 'splash pad, open May 1 to September 30',
  },
]

const oakPark = (changes: Partial<ResearchedListing> = {}): ResearchedListing => ({
  candidate: 'Oak Park',
  kind: 'place',
  categories: ['parks-playgrounds'],
  area: 'downtown-central',
  website: url,
  description: 'A small park with a playground and summer water play.',
  sources: { city: { url, page: 'oak.txt', readOn: '2026-12-27', savedBy: 'agent' } },
  facts: facts(),
  suggestions: {},
  editorConfirmed: [],
  conflicts: [],
  ...changes,
})

/** Oak Park with the first fact of a field changed. */
const withFact = (field: Fact['field'], changes: object) =>
  oakPark({
    facts: facts().map((fact, i, all) =>
      i === all.findIndex((f) => f.field === field) ? ({ ...fact, ...changes } as Fact) : fact,
    ),
  })

const splashPadAllYear = () =>
  oakPark({
    facts: facts().map((fact) =>
      fact.field === 'amenity' && fact.value === 'Splash pad'
        ? { ...fact, season: undefined }
        : fact,
    ),
  })

const without = (field: Fact['field']) => facts().filter((fact) => fact.field !== field)

const usualBatch: Batch = {
  freeUnlessFeeStated: false,
  allAgesUnlessStated: false,
  sites: { 'parks.example.gov': { savedBy: 'agent', rules: 'Allowed.' } },
}
const withRules: Batch = {
  ...usualBatch,
  freeUnlessFeeStated: true,
  allAgesUnlessStated: true,
}

/** Supported verdicts for everything the Listings claim. */
const supported = (listings: ResearchedListing[], batch = usualBatch) =>
  listings.flatMap((listing) =>
    claimsOf(listing, batch).map(({ claim }) => ({
      candidate: listing.candidate,
      claim,
      supported: true,
      reason: 'Stated.',
    })),
  )

const check = (listings: ResearchedListing[], changes: Partial<BatchInput> = {}) =>
  checkBatch({
    batch: usualBatch,
    candidates: ['Oak Park', 'Elm Park'].map((name) => ({
      decision: 'trial',
      name,
      area: 'Downtown/Central',
    })),
    listings,
    pages: new Map([['oak.txt', page]]),
    verdicts: supported(listings),
    today: '2026-12-27',
    ...changes,
  })

const codes = (listing: ResearchedListing, changes?: Partial<BatchInput>) =>
  check([listing], changes)[0].problems.map(({ code }) => code)

describe('checkBatch', () => {
  it('marks a fully supported Listing ready', () => {
    expect(check([oakPark()])).toEqual([
      { candidate: 'Oak Park', status: 'ready', byRule: {}, problems: [] },
    ])
  })

  it.each<[string, ResearchedListing, string]>([
    ['a quote not on the page', withFact('title', { quote: 'Oak Grove' }), 'quote'],
    ['a very long quote', withFact('title', { quote: 'Oak Park '.repeat(40) }), 'quote'],
    ['an unknown source', withFact('title', { source: 'county' }), 'source'],
    ['an invalid phone', withFact('phone', { value: '555-0100' }), 'invalid'],
    ['a phone its quote contradicts', withFact('phone', { value: '702-555-0199' }), 'invalid'],
    ['an address without a city', withFact('address', { value: '100 N Oak St' }), 'invalid'],
    [
      'a street number its quote contradicts',
      withFact('address', { value: '10 N Oak St, Las Vegas, NV 89101' }),
      'invalid',
    ],
    [
      'a ZIP code its quote contradicts',
      withFact('address', { value: '100 N Oak St, Las Vegas, NV 89102' }),
      'invalid',
    ],
    ['ages out of order', withFact('ageRange', { value: { min: 60, max: 12 } }), 'invalid'],
    ['an unapproved Amenity', withFact('amenity', { value: 'Zip line' }), 'invalid'],
    [
      'an impossible season',
      withFact('amenity', {
        value: 'Restrooms',
        season: { startMonth: 2, startDay: 30, endMonth: 9, endDay: 1 },
      }),
      'invalid',
    ],
    ['a splash pad with no season', splashPadAllYear(), 'no-season'],
    ['a repeated fact', oakPark({ facts: [...facts(), facts()[0]] }), 'invalid'],
    ['no cost', oakPark({ facts: without('costTier') }), 'missing'],
    ['no Age Range', oakPark({ facts: without('ageRange') }), 'missing'],
    [
      'an Age Range that is only suggested',
      oakPark({ facts: without('ageRange'), suggestions: { ageRange: { min: 0, max: 227 } } }),
      'age-suggested',
    ],
    ['a Place without an address', oakPark({ facts: without('address') }), 'missing'],
    ['no Area', oakPark({ area: undefined }), 'missing'],
    ['an Area the Editor did not approve', oakPark({ area: 'henderson' }), 'conflict'],
    ['an unknown Area', oakPark({ area: 'reno' }), 'invalid'],
    [
      'a recorded conflict',
      oakPark({ conflicts: [{ field: 'hours', note: 'Differ.' }] }),
      'conflict',
    ],
    ['a website that is not a source', oakPark({ website: 'https://oak.example.com' }), 'source'],
    [
      'a description copied from the page',
      oakPark({
        description: 'Families can enjoy a wide range of fun activities here all year.',
      }),
      'copied',
    ],
  ])('sends %s to the Editor', (_, listing, code) => {
    expect(codes(listing)).toEqual([code])
  })

  it('always sends higher-risk Categories to the Editor', () => {
    const listing = oakPark({ categories: ['parks-playgrounds', 'healthcare'] })
    expect(codes(listing)).toEqual(['higher-risk'])
  })

  it('refuses a candidate the Editor did not choose', () => {
    const candidates = [{ decision: 'later', name: 'Oak Park', area: 'Downtown/Central' }]
    expect(codes(oakPark(), { candidates })).toEqual(['not-chosen'])
  })

  it.each([
    ['is not in batch.json', { sites: {} }],
    [
      'only the Editor may save from',
      { sites: { 'parks.example.gov': { savedBy: 'editor' as const, rules: 'Blocked.' } } },
    ],
  ])('refuses a site that %s', (_, batch) => {
    expect(codes(oakPark(), { batch: { ...usualBatch, ...batch } })).toEqual(['source'])
  })

  it('refuses a ruled-out site even when batch.json lists it', () => {
    const maps = 'https://maps.google.com/oak'
    const listing = oakPark({
      website: maps,
      sources: { city: { url: maps, page: 'oak.txt', readOn: '2026-12-27', savedBy: 'agent' } },
    })
    const batch = {
      ...usualBatch,
      sites: { 'maps.google.com': { savedBy: 'agent' as const, rules: 'None.' } },
    }
    expect(codes(listing, { batch })).toEqual(['source'])
  })

  it.each(['2026-12-28', '2026-02-30', 'today'])('refuses %s as the date read', (readOn) => {
    const sources = { city: { url, page: 'oak.txt', readOn, savedBy: 'agent' as const } }
    expect(codes(oakPark({ sources }))).toEqual(['source'])
  })

  it('reports a missing page once', () => {
    expect(codes(oakPark(), { pages: new Map() })).toEqual(['source'])
  })

  it('flags a closure notice, but not ordinary closing times', () => {
    const saying = (text: string) => ({ pages: new Map([['oak.txt', `${page}\n${text}`]]) })
    expect(codes(oakPark(), saying('This park is temporarily closed.'))).toEqual(['closed'])
    expect(codes(oakPark(), saying('Office closed Sundays and holidays.'))).toEqual([])
    expect(codes(oakPark(), saying('Closed for lunch 12 p.m. to 1 p.m.'))).toEqual([])
  })

  it('drops the closure notice once the Editor confirms the place is open', () => {
    const pages = new Map([['oak.txt', `${page}\nThis park is temporarily closed.`]])
    const editorConfirmed = [{ note: 'It is open.', on: '2026-12-27' }]
    expect(codes(oakPark({ editorConfirmed }), { pages })).toEqual([])
  })

  it('accepts a website given on a source page', () => {
    const website = 'https://oak.example.com'
    const pages = new Map([['oak.txt', `${page}\nWEBLINK: ${website}`]])
    expect(codes(oakPark({ website }), { pages })).toEqual([])
  })

  it('needs a second check of every fact as it now stands', () => {
    const verdicts = supported([oakPark()])
    const changed = withFact('costTier', { quote: 'Free entry for ages' })
    expect(codes(oakPark(), { verdicts: [] })).toHaveLength(facts().length + 1)
    expect(codes(changed, { verdicts })).toEqual(['support-pending'])
  })

  it('counts any doubt from the second check', () => {
    const claim = factClaim(facts()[2])
    const doubt = { candidate: 'Oak Park', claim, supported: false, reason: 'City Hall number.' }
    const { problems } = check([oakPark()], { verdicts: [...supported([oakPark()]), doubt] })[0]
    expect(problems).toEqual([
      { code: 'unsupported', message: 'The phone may be wrong: City Hall number.' },
    ])
  })

  it('takes the cost and ages the Editor decided, but not over what a page states', () => {
    const editorDecided = {
      costTier: 'free' as const,
      ageRange: { min: 0, max: 227 },
      note: 'No page says.',
      on: '2026-12-27',
    }
    const silent = facts().filter(({ field }) => field !== 'costTier' && field !== 'ageRange')
    expect(codes(oakPark({ facts: silent, editorDecided }))).toEqual([])
    expect(codes(oakPark({ editorDecided }))).toEqual(['conflict', 'conflict'])
  })

  describe('with the rules for public parks', () => {
    const allAges = { min: 0, max: 227 }
    const silent = oakPark({
      facts: facts().filter(({ field }) => field !== 'costTier' && field !== 'ageRange'),
    })

    it('makes a park Free and All Ages once the second check agrees', () => {
      const verdicts = supported([silent], withRules)
      const byRule = { costTier: 'free', ageRange: allAges }
      expect(check([silent], { batch: withRules, verdicts })).toEqual([
        { candidate: 'Oak Park', status: 'ready', byRule, problems: [] },
      ])
      expect(codes(silent, { batch: withRules })).toEqual(['support-pending', 'support-pending'])
    })

    it('puts stated facts and suggested ages first', () => {
      const suggested = { ...silent, suggestions: { ageRange: { min: 0, max: 71 } } }
      expect(check([oakPark()], { batch: withRules })[0].byRule).toEqual({})
      expect(check([suggested], { batch: withRules })[0].byRule).toEqual({ costTier: 'free' })
      expect(codes(suggested, { batch: withRules })).toContain('age-suggested')
    })

    it('gives a splash pad the usual season, but not a pool', () => {
      const splashPadSeason = { startMonth: 5, startDay: 1, endMonth: 9, endDay: 30 }
      const batch = { ...usualBatch, splashPadSeason }
      expect(check([splashPadAllYear()], { batch })[0]).toMatchObject({
        status: 'ready',
        byRule: { splashPadSeason },
      })
      expect(check([oakPark()], { batch })[0].byRule).toEqual({})
      const pool = withFact('amenity', { value: 'Swimming pool' })
      expect(codes(pool, { batch })).toEqual(['no-season'])
    })

    it('leaves other Categories alone', () => {
      const library = { ...silent, categories: ['libraries'] }
      expect(check([library], { batch: withRules })[0].byRule).toEqual({})
    })
  })

  describe('duplicates', () => {
    const elm = (title: string, address: string) =>
      oakPark({
        candidate: 'Elm Park',
        website: undefined,
        facts: facts().map((fact) => {
          if (fact.field === 'title') return { ...fact, value: title }
          if (fact.field === 'address') return { ...fact, value: address }
          return fact
        }),
      })
    // Each keeps Oak Park's phone number, as parks run by one department do.
    it.each([
      ['the same name', 'Oak Park (Downtown)', '100 S Elm Rd, Las Vegas, NV 89101', true],
      ['the same address', 'Elm Park', '100 North Oak Street, Las Vegas, NV 89101', true],
      ['a similar name and phone', 'Oak Park Annex', '100 S Elm Rd, Las Vegas, NV 89101', true],
      ['only the same phone', 'Elm Park', '100 S Elm Rd, Las Vegas, NV 89101', false],
    ])('compares Listings with %s', (_, title, address, isDuplicate) => {
      const found = check([oakPark(), elm(title, address)]).map(({ problems }) =>
        problems.map(({ code }) => code),
      )
      expect(found).toEqual(isDuplicate ? [['duplicate'], ['duplicate']] : [[], []])
    })
  })
})

describe('readCandidates', () => {
  it('reads quoted cells, Windows line ends and moved columns, as spreadsheets save them', () => {
    const csv =
      '\uFEFFname,notes,area,decision\r\n"Oak ""Big"" Park","a, b\nc",East,trial\r\nElm,,,drop\r\n'
    expect(readCandidates(csv)).toEqual([
      { decision: 'trial', name: 'Oak "Big" Park', area: 'East' },
      { decision: 'drop', name: 'Elm', area: '' },
    ])
  })

  it('refuses an unknown decision', () => {
    expect(() => readCandidates('decision,name,area\nTrail,Oak Park,East')).toThrow(/Oak Park/)
  })
})

describe('readBatch', () => {
  let folder: string
  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'batch-'))
    await writeFile(path.join(folder, 'batch.json'), '{ "sites": {} }')
    await writeFile(
      path.join(folder, 'candidates.csv'),
      'decision,name,area\ntrial,Oak Park,East\n',
    )
  })
  afterEach(() => rm(folder, { recursive: true }))

  it('reads a batch before any research', async () => {
    expect(await readBatch(folder)).toMatchObject({ listings: [], verdicts: [] })
  })

  it('names the file and the field that break the format', async () => {
    await mkdir(path.join(folder, 'listings'))
    const listing = { ...oakPark(), facts: [{ field: 'parking', value: 'Yes' }] }
    await writeFile(path.join(folder, 'listings', 'oak.json'), JSON.stringify(listing))
    await expect(readBatch(folder)).rejects.toThrow(/oak\.json[\s\S]*facts/)
  })
})

describe('pageText', () => {
  it('keeps text and image titles, and drops scripts and comments', () => {
    const html = `<body><!-- old --><script>var a = 1</script><style>p {}</style>
      <p>Playground &amp;\n trail</p><img alt="" title="DOG PARK"><img alt="Pool" title="Pool"></body>`
    expect(pageText(html)).toBe('Playground & trail\nDOG PARK\nPool\n')
  })

  it('reads a page whose styles are broken', () => {
    expect(pageText('<style>p{left:calc(@)</style><p>Clinic</p>')).toBe('Clinic\n')
  })
})

describe('judgeBatch', () => {
  const input = (verdicts: BatchInput['verdicts']) => ({
    batch: usualBatch,
    candidates: [],
    listings: [oakPark({ suggestions: { amenities: ['Zip line'] } })],
    pages: new Map([['oak.txt', page]]),
    verdicts,
  })
  const answer = (count: number) => ({
    verdicts: Array.from({ length: count }, (_, i) => ({
      number: i + 1,
      supported: i > 0,
      reason: 'Because.',
    })),
  })

  it('judges only new claims, and drops verdicts on changed ones', async () => {
    const [title, ...rest] = supported([oakPark()])
    const old = { ...title, claim: '{"field":"title","value":"Old Park"}' }
    const prompts: string[] = []
    const verdicts = await judgeBatch(input([old, ...rest]), async (prompt) => {
      prompts.push(prompt)
      return answer(1)
    })
    expect(prompts).toHaveLength(1)
    expect(JSON.parse(prompts[0]).claims).toMatchObject([{ number: 1, value: 'Oak Park' }])
    expect(prompts[0]).not.toContain('Zip line')
    expect(verdicts).toEqual([...rest, { ...title, supported: false, reason: 'Because.' }])
  })

  it('fails if a claim gets no verdict', async () => {
    await expect(judgeBatch(input([]), async () => answer(2))).rejects.toThrow(/Oak Park/)
  })
})

describe('dataText', () => {
  it('writes one value per line, without empty ones', () => {
    const json = '{"features":[{"attributes":{"NAME":"OAK PARK","POOL":null,"DOGPARK":"No"}}]}'
    expect(dataText(json)).toBe('NAME: OAK PARK\nDOGPARK: No\n')
  })
})

describe('the review', () => {
  const withRules: Batch = { ...usualBatch, freeUnlessFeeStated: true }

  it('lists what visitors would see, leaving out what the rules filled in', () => {
    const listing = oakPark({ facts: without('costTier') })
    const items = reviewItems(listing, withRules)
    expect(items.map(({ label, value }) => `${label}: ${value}`)).toEqual([
      'Name: Oak Park',
      'Address: 100 N Oak St, Las Vegas, NV 89101',
      'Phone: 702-555-0100',
      'Ages: 0–17',
      'Amenity: Playground',
      'Amenity: Splash pad (May 1 – Sep 30)',
      'Area: downtown-central',
      `Website: ${url}`,
      `Description: ${listing.description}`,
    ])
    expect(items[0]).toMatchObject({ url, quote: 'Oak Park' })
    expect(filledByRule(listing, withRules)).toEqual(['Free'])
    expect(new Set(items.map(({ id }) => id)).size).toBe(items.length)
  })

  it('counts marks on facts as they now stand', () => {
    const listing = oakPark()
    const input: BatchInput = {
      batch: usualBatch,
      candidates: [{ decision: 'trial', name: 'Oak Park', area: 'Downtown/Central' }],
      listings: [listing],
      pages: new Map([['oak.txt', page]]),
      verdicts: supported([listing]),
      today: '2026-12-27',
    }
    const [name, address, phone, ...rest] = reviewItems(listing, usualBatch)
    const review = {
      'Oak Park': {
        seconds: 90,
        note: '',
        marks: {
          [name.id]: { mark: 'right' as const },
          [address.id]: { mark: 'serious' as const },
          [phone.id]: { mark: 'wrong' as const },
          'an old fact': { mark: 'wrong' as const },
        },
      },
    }
    const score = {
      trialListings: 1,
      ready: 1,
      checkedFacts: 3,
      wrongFacts: 2,
      seriousErrors: 1,
      uncheckedFacts: rest.length,
      seconds: 90,
    }
    expect(scoreTrial(input, checkBatch(input), review)).toEqual(score)
    // Only errors that automatic checks let through count as serious ones for the trial.
    const doubted = { ...input, verdicts: [] }
    expect(scoreTrial(doubted, checkBatch(doubted), review)).toMatchObject({
      ready: 0,
      seriousErrors: 0,
    })
  })
  it('covers only the sample, but counts every ready Listing', () => {
    const elmPark = oakPark({
      candidate: 'Elm Park',
      website: undefined,
      facts: [
        { field: 'title', value: 'Elm Park', source: 'city', quote: 'Elm Park' },
        {
          field: 'address',
          value: '200 S Elm St, Las Vegas, NV 89101',
          source: 'city',
          quote: '200 S Elm St, Las Vegas, NV 89101',
        },
        { field: 'costTier', value: 'free', source: 'city', quote: 'Free' },
        { field: 'ageRange', value: { min: 0, max: 215 }, source: 'city', quote: 'ages 0-17' },
      ],
      sources: { city: { url, page: 'elm.txt', readOn: '2026-12-27', savedBy: 'agent' } },
    })
    const listings = [oakPark(), elmPark]
    const input: BatchInput = {
      batch: { ...usualBatch, sample: ['Oak Park'] },
      candidates: ['Oak Park', 'Elm Park'].map((name) => ({
        decision: 'trial',
        name,
        area: 'Downtown/Central',
      })),
      listings,
      pages: new Map([
        ['oak.txt', page],
        ['elm.txt', 'Elm Park\n200 S Elm St, Las Vegas, NV 89101\nFree for ages 0-17'],
      ]),
      verdicts: supported(listings),
      today: '2026-12-27',
    }
    const review = { 'Elm Park': { seconds: 60, note: '', marks: {} } }
    const data = reviewData(input, review)
    expect(data.listings.map(({ candidate }) => candidate)).toEqual(['Oak Park'])
    expect(data.score).toMatchObject({
      ready: 2,
      uncheckedFacts: reviewItems(listings[0], usualBatch).length,
      seconds: 0,
    })
    const misspelt = { ...input, batch: { ...usualBatch, sample: ['Oka Park'] } }
    expect(() => reviewData(misspelt, {})).toThrow('Oka Park')
  })
})

describe('ageText', () => {
  it.each([
    [0, 227, '0–18'],
    [6, 71, '6 months–5'],
    [6, 11, '6 months–11 months'],
    [0, 11, '0–11 months'],
    [30, 65, '2 years 6 months–5 years 5 months'],
    [6, 12, '6 months–12 months'],
    [6, 23, '6 months–1'],
    [36, 60, '3–5 years 0 months'],
  ])('writes %i to %i months as %s', (min, max, text) => {
    expect(ageText({ min, max })).toBe(text)
  })
})

describe('addresses with a suite', () => {
  const suite = '100 N Oak St, Suite 2, Henderson, NV 89002'

  it.each([
    ['100 N Oak St Suite 2, Henderson, NV 89002', 'same'],
    ['100 N Oak St Ste. 2, Henderson, NV', 'same'],
    ['100 N Oak St #2, Henderson, NV', 'same'],
    ['100 N Oak St #4, Henderson, NV', 'different'],
    ['100 N Oak St, Henderson, NV', 'unsure'],
  ])('compares %s as %s', (address, result) => {
    expect(compareAddresses(suite, address)).toBe(result)
    expect(compareAddresses(address, suite)).toBe(result)
  })

  it('tells apart buildings that share a suite number', () => {
    const building = (name: string) => `100 N Oak St, Building ${name} Suite 2, Henderson, NV`
    expect(compareAddresses(building('A'), building('B'))).toBe('different')
    expect(compareAddresses(building('A'), building('A'))).toBe('same')
  })

  it('still counts as the same street address when looking for duplicates', () => {
    const inline = identityOf({ name: 'Oak', address: '100 N Oak St Suite 2, Henderson, NV' })
    const bare = identityOf({ name: 'Elm', address: '100 N Oak St, Henderson, NV' })
    expect(sameAs(inline, bare)).toBe('address')
  })
})
