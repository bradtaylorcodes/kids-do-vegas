import type { Payload, RequiredDataFromCollectionSlug } from 'payload'

import { dateInLasVegas, lasVegasTime, lasVegasTimeZone } from '../fields/lasVegasTime'
import { slugify } from '../fields/slug'
import {
  automaticTranslationContext,
  skipAutomaticTranslationContext,
} from '../fields/translationStatus'
import { fromYears } from '../fields/ages'
import type { Listing } from '../payload-types'

/**
 * Sample Organizations for local development and CI, for the sample Resources and Events
 * to use. Never loaded in previews or production. Phone numbers are fictional.
 */
export const sampleOrganizations = [
  {
    name: 'Las Vegas-Clark County Library District',
    website: 'https://lvccld.org',
    phone: '702-555-0101',
    description: {
      en: 'Public libraries across the valley, with storytimes, homework help and free programs.',
      es: 'Bibliotecas públicas en todo el valle, con cuentos, ayuda con tareas y programas gratuitos.',
    },
  },
  {
    name: 'Henderson Libraries',
    website: 'https://hendersonlibraries.com',
    phone: '702-555-0102',
    description: { en: 'Public libraries serving Henderson.' },
  },
  {
    name: 'Three Square Food Bank',
    website: 'https://www.threesquare.org',
    phone: '702-555-0103',
    description: {
      en: 'Southern Nevada’s food bank, with free grocery distributions for families.',
      es: 'El banco de alimentos del sur de Nevada, con entregas gratuitas de comida para familias.',
    },
  },
  {
    name: 'Discovery Children’s Museum',
    website: 'https://discoverykidslv.org',
    phone: '702-555-0104',
    description: { en: 'A hands-on museum for kids, downtown.' },
  },
]

/** Sample Locations across several Areas, each linked to an Area by slug. */
export const sampleLocations = [
  {
    name: 'Clark County Library',
    address: '1401 E Flamingo Rd, Las Vegas, NV 89119',
    area: 'east',
  },
  {
    name: 'Summerlin Library',
    address: '1771 Inner Circle Dr, Las Vegas, NV 89134',
    area: 'summerlin',
  },
  {
    name: 'Green Valley Library',
    address: '2797 N Green Valley Pkwy, Henderson, NV 89014',
    area: 'henderson',
  },
  {
    name: 'Three Square Food Bank',
    address: '4190 N Pecos Rd, North Las Vegas, NV 89115',
    area: 'north-las-vegas',
  },
  {
    name: 'Discovery Children’s Museum',
    address: '360 Promenade Pl, Las Vegas, NV 89106',
    area: 'downtown-central',
  },
  {
    name: 'Boulder City Library',
    address: '701 Adams Blvd, Boulder City, NV 89005',
    area: 'boulder-city',
  },
  {
    name: 'Cornerstone Park',
    address: '1600 Wigwam Pkwy, Henderson, NV 89074',
    area: 'henderson',
  },
  {
    name: 'Pavilion Center Pool',
    address: '101 S Pavilion Center Dr, Las Vegas, NV 89144',
    area: 'summerlin',
  },
]

interface Translated {
  en: string
  es?: string
}

/**
 * Who wrote a sample Listing's Spanish: the Editor (Edited, the default) or automatic
 * translation (Automatic). A Listing with no Spanish is Not translated.
 */
type SpanishBy = 'editor' | 'automatic'

interface SampleResource {
  kind: 'place' | 'service'
  title: Translated
  description: Translated
  priceNote?: Translated
  hours?: Translated
  splashPad?: boolean
  schedule?: Translated
  /** Category slugs. */
  categories: string[]
  /** An Organization name. */
  organization?: string
  /** Location names. None makes the Resource Valley-wide. */
  locations?: string[]
  ageRange: Listing['ageRange']
  costTier: Listing['costTier']
  website?: string
  phone?: string
  spanishBy?: SpanishBy
}

/**
 * Sample Resources covering the edge cases: Valley-wide ones, All Ages ones, every Cost
 * Tier, several Locations, and every Translation Status.
 */
export const sampleResources: SampleResource[] = [
  {
    title: {
      en: 'Library Cards and Homework Help',
      es: 'Tarjetas de biblioteca y ayuda con tareas',
    },
    description: {
      en: 'Free library cards for kids of any age, with homework help after school.',
      es: 'Tarjetas de biblioteca gratuitas para niños de cualquier edad, con ayuda con tareas después de clases.',
    },
    kind: 'service',
    categories: ['libraries'],
    organization: 'Las Vegas-Clark County Library District',
    locations: ['Clark County Library', 'Summerlin Library'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://lvccld.org',
    phone: '702-555-0101',
  },
  {
    title: { en: 'Green Valley Library' },
    description: { en: 'A Henderson library with a big children’s room.' },
    kind: 'place',
    categories: ['libraries'],
    organization: 'Henderson Libraries',
    locations: ['Green Valley Library'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://hendersonlibraries.com',
  },
  {
    title: { en: 'Boulder City Library' },
    description: { en: 'The public library in Boulder City.' },
    kind: 'place',
    categories: ['libraries'],
    locations: ['Boulder City Library'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
  },
  {
    title: { en: 'Free Grocery Distribution', es: 'Entrega gratuita de alimentos' },
    description: {
      en: 'Free groceries for families, no sign-up needed.',
      es: 'Alimentos gratuitos para familias, sin necesidad de registrarse.',
    },
    schedule: { en: '2nd Saturday, 9–11am', es: 'Segundo sábado, de 9 a 11am' },
    kind: 'service',
    categories: ['family-assistance'],
    organization: 'Three Square Food Bank',
    locations: ['Three Square Food Bank'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://www.threesquare.org',
  },
  {
    title: { en: 'Nevada 211', es: 'Nevada 211' },
    spanishBy: 'automatic',
    description: {
      en: 'A free helpline for food, housing, childcare and other help, open every day.',
      es: 'Una línea de ayuda gratuita para comida, vivienda, cuidado infantil y más, abierta todos los días.',
    },
    schedule: { en: 'Every day, 24 hours', es: 'Todos los días, las 24 horas' },
    kind: 'service',
    categories: ['family-assistance', 'childcare'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://www.nevada211.org',
    phone: '211',
  },
  {
    title: { en: 'Online Tutoring' },
    description: { en: 'Free live tutoring online with a library card, for grades K–12.' },
    kind: 'service',
    categories: ['education'],
    organization: 'Las Vegas-Clark County Library District',
    ageRange: { min: 5, max: 18 },
    costTier: 'free',
    website: 'https://lvccld.org',
  },
  {
    title: { en: 'Discovery Children’s Museum', es: 'Museo Infantil Discovery' },
    description: {
      en: 'Three floors of hands-on exhibits for kids, downtown.',
      es: 'Tres pisos de exhibiciones interactivas para niños, en el centro.',
    },
    priceNote: {
      en: '$19.95 per person, under 1 free',
      es: '$19.95 por persona, menores de 1 año gratis',
    },
    kind: 'place',
    categories: ['museums-attractions'],
    organization: 'Discovery Children’s Museum',
    locations: ['Discovery Children’s Museum'],
    ageRange: { min: 0, max: 12 },
    costTier: 'paid',
    website: 'https://discoverykidslv.org',
    phone: '702-555-0104',
  },
  {
    title: { en: 'Cornerstone Park', es: 'Parque Cornerstone' },
    spanishBy: 'automatic',
    description: {
      en: 'A big park with a lake, a splash pad, and playgrounds for little kids and big kids.',
      es: 'Un parque grande con lago, área de chapoteo y juegos para niños pequeños y grandes.',
    },
    splashPad: true,
    hours: { en: 'Daily, 6am to 11pm', es: 'Todos los días, de 6am a 11pm' },
    kind: 'place',
    categories: ['parks-playgrounds'],
    locations: ['Cornerstone Park'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
  },
  {
    title: { en: 'Pavilion Center Pool Open Swim' },
    description: { en: 'An indoor pool with open swim for families.' },
    priceNote: { en: '$2 per child, $3 per adult' },
    kind: 'place',
    categories: ['sports-swim'],
    locations: ['Pavilion Center Pool'],
    ageRange: { min: 0, max: 18 },
    costTier: 'paid',
    phone: '702-555-0105',
  },
  {
    title: { en: 'Teen Makerspace', es: 'Espacio creativo para adolescentes' },
    description: {
      en: 'Music recording, 3D printing and art supplies for teens.',
      es: 'Grabación de música, impresión 3D y materiales de arte para adolescentes.',
    },
    priceNote: { en: 'Small fee for 3D printing', es: 'Pequeño costo por impresión 3D' },
    kind: 'place',
    categories: ['music-arts'],
    organization: 'Las Vegas-Clark County Library District',
    locations: ['Clark County Library'],
    ageRange: { min: 13, max: 18 },
    costTier: 'free',
  },
]

interface SampleEvent {
  category?: string
  title: Translated
  description: Translated
  priceNote?: Translated
  /** Days after the seed runs, so the sample Events are always upcoming. */
  day: number
  /** The Las Vegas start time, like "10:30". */
  time: string
  minutes: number
  /** A Location name. None makes the Event Valley-wide. */
  location?: string
  /** An Organization name. */
  organization?: string
  ageRange: Listing['ageRange']
  costTier: Listing['costTier']
  kind: NonNullable<Listing['eventKind']>
  registrationUrl?: string
  overrides?: Listing['overrides']
  /** Set for an Event the library calendar Collector brought in. */
  collected?: { sourceId: string; url: string }
  spanishBy?: SpanishBy
}

const library = 'Las Vegas-Clark County Library District'
const museum = 'Discovery Children’s Museum'
const libraryEvent = (id: number) => ({
  sourceId: `lvccld-${id}`,
  url: `https://lvccld.org/events/${id}`,
})

/**
 * Sample Events covering the edge cases: Valley-wide ones, ones at a Resource's Location,
 * Special and Regular ones, both Cost Tiers, a title repeated on the same day (three Baby
 * Storytimes on day 2), a hidden one, collected ones, and every Translation Status.
 */
export const sampleEvents: SampleEvent[] = [
  {
    title: { en: 'Baby Storytime', es: 'Cuentos para bebés' },
    description: {
      en: 'Songs, rhymes and board books for babies and their grown-ups.',
      es: 'Canciones, rimas y libros para bebés y sus familias.',
    },
    day: 2,
    time: '10:00',
    minutes: 30,
    location: 'Clark County Library',
    organization: library,
    ageRange: { min: 0, max: 2 },
    costTier: 'free',
    kind: 'regular',
    collected: libraryEvent(1001),
  },
  {
    title: { en: 'Baby Storytime', es: 'Cuentos para bebés' },
    description: {
      en: 'Songs, rhymes and board books for babies and their grown-ups.',
      es: 'Canciones, rimas y libros para bebés y sus familias.',
    },
    day: 2,
    time: '11:00',
    minutes: 30,
    location: 'Summerlin Library',
    organization: library,
    ageRange: { min: 0, max: 2 },
    costTier: 'free',
    kind: 'regular',
    collected: libraryEvent(1002),
  },
  {
    title: { en: 'Baby Storytime' },
    description: { en: 'Lap-sit stories and songs for babies.' },
    day: 2,
    time: '10:30',
    minutes: 30,
    location: 'Green Valley Library',
    organization: 'Henderson Libraries',
    ageRange: { min: 0, max: 2 },
    costTier: 'free',
    kind: 'regular',
  },
  {
    title: { en: 'Baby Storytime', es: 'Cuentos para bebés' },
    description: {
      en: 'Songs, rhymes and board books for babies and their grown-ups.',
      es: 'Canciones, rimas y libros para bebés y sus familias.',
    },
    day: 9,
    time: '10:00',
    minutes: 30,
    location: 'Clark County Library',
    organization: library,
    ageRange: { min: 0, max: 2 },
    costTier: 'free',
    kind: 'regular',
    collected: libraryEvent(1003),
  },
  {
    title: { en: 'Bilingual Storytime', es: 'Cuentos bilingües' },
    description: {
      en: 'Stories and songs in English and Spanish.',
      es: 'Cuentos y canciones en inglés y español.',
    },
    day: 2,
    time: '15:00',
    minutes: 45,
    location: 'Clark County Library',
    organization: library,
    ageRange: { min: 2, max: 6 },
    costTier: 'free',
    kind: 'regular',
  },
  {
    title: { en: 'Toddler Storytime' },
    description: { en: 'Stories, songs and movement for toddlers.' },
    day: 3,
    time: '10:00',
    minutes: 30,
    location: 'Boulder City Library',
    ageRange: { min: 1, max: 3 },
    costTier: 'free',
    kind: 'regular',
  },
  {
    title: { en: 'Toddler Tuesday', es: 'Martes de pequeños' },
    description: {
      en: 'Music, messy play and a story in the toddler gallery.',
      es: 'Música, juego libre y un cuento en la galería de los pequeños.',
    },
    priceNote: { en: 'Included with admission', es: 'Incluido con la entrada' },
    day: 3,
    time: '09:30',
    minutes: 90,
    location: museum,
    organization: museum,
    ageRange: { min: 1, max: 3 },
    costTier: 'paid',
    kind: 'regular',
  },
  {
    title: { en: 'Family Lego Club', es: 'Club familiar de Lego' },
    spanishBy: 'automatic',
    description: {
      en: 'Build together with the library’s Lego collection.',
      es: 'Construyan juntos con la colección de Lego de la biblioteca.',
    },
    day: 4,
    time: '16:00',
    minutes: 60,
    location: 'Summerlin Library',
    organization: library,
    ageRange: { min: 5, max: 12 },
    costTier: 'free',
    kind: 'regular',
  },
  {
    title: { en: 'Family Swim Night' },
    category: 'sports-swim',
    description: { en: 'Open swim with games and floats for the whole family.' },
    priceNote: { en: '$2 per child, $3 per adult' },
    day: 4,
    time: '18:00',
    minutes: 120,
    location: 'Pavilion Center Pool',
    ageRange: { min: 0, max: 18 },
    costTier: 'paid',
    kind: 'regular',
    // The Editor marked it Regular, and the Collector keeps it that way.
    overrides: { kind: true },
  },
  {
    title: { en: 'Family Swim Night' },
    category: 'sports-swim',
    description: { en: 'Open swim with games and floats for the whole family.' },
    priceNote: { en: '$2 per child, $3 per adult' },
    day: 11,
    time: '18:00',
    minutes: 120,
    location: 'Pavilion Center Pool',
    ageRange: { min: 0, max: 18 },
    costTier: 'paid',
    kind: 'regular',
    overrides: { kind: true },
  },
  {
    title: { en: 'Sensory-Friendly Morning', es: 'Mañana sensorial' },
    description: {
      en: 'The museum opens early with lower lights and sound for kids with sensory needs.',
      es: 'El museo abre temprano con menos luz y sonido para niños con necesidades sensoriales.',
    },
    priceNote: { en: '$10 per person', es: '$10 por persona' },
    day: 5,
    time: '08:00',
    minutes: 90,
    location: museum,
    organization: museum,
    ageRange: { min: 0, max: 12 },
    costTier: 'paid',
    kind: 'special',
    registrationUrl: 'https://discoverykidslv.org/sensory',
  },
  {
    title: { en: 'Teen Open Mic Night', es: 'Micrófono abierto para adolescentes' },
    description: {
      en: 'Music, poetry and comedy by teens, for teens.',
      es: 'Música, poesía y comedia de adolescentes, para adolescentes.',
    },
    day: 5,
    time: '18:00',
    minutes: 120,
    location: 'Clark County Library',
    organization: library,
    ageRange: { min: 13, max: 18 },
    costTier: 'free',
    kind: 'special',
  },
  {
    title: { en: 'Online Family Trivia Night', es: 'Noche de trivia familiar en línea' },
    description: {
      en: 'Team up from home for trivia on video chat.',
      es: 'Formen un equipo desde casa para jugar trivia por videollamada.',
    },
    day: 6,
    time: '19:00',
    minutes: 60,
    organization: library,
    ageRange: { min: 6, max: 18 },
    costTier: 'free',
    kind: 'special',
    registrationUrl: 'https://lvccld.org/trivia',
  },
  {
    title: { en: 'Teen 3D Printing Workshop' },
    description: { en: 'Design a keychain and print it in the makerspace.' },
    day: 6,
    time: '15:30',
    minutes: 90,
    location: 'Clark County Library',
    organization: library,
    ageRange: { min: 13, max: 18 },
    costTier: 'free',
    kind: 'special',
    registrationUrl: 'https://lvccld.org/events/1004',
    collected: libraryEvent(1004),
  },
  {
    title: { en: 'Dinosaur Discovery Day', es: 'Día de descubrimiento de dinosaurios' },
    description: {
      en: 'Fossil digs, a dino puppet show and crafts all day.',
      es: 'Excavación de fósiles, un show de títeres de dinosaurios y manualidades todo el día.',
    },
    priceNote: { en: 'Included with admission', es: 'Incluido con la entrada' },
    day: 7,
    time: '10:00',
    minutes: 360,
    location: museum,
    organization: museum,
    ageRange: { min: 3, max: 10 },
    costTier: 'paid',
    kind: 'special',
  },
  {
    title: { en: 'Kids’ Coding Workshop (Online)' },
    description: { en: 'Make a simple game in a live online class.' },
    day: 8,
    time: '16:00',
    minutes: 60,
    ageRange: { min: 8, max: 14 },
    costTier: 'free',
    kind: 'special',
    registrationUrl: 'https://lvccld.org/coding',
  },
  {
    title: { en: 'Winter Lights Walk', es: 'Paseo de luces de invierno' },
    spanishBy: 'automatic',
    description: {
      en: 'Stroll the lake path under thousands of lights, with cocoa and carolers.',
      es: 'Caminen por el lago bajo miles de luces, con chocolate caliente y villancicos.',
    },
    day: 10,
    time: '17:30',
    minutes: 120,
    location: 'Cornerstone Park',
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    kind: 'special',
  },
  {
    title: { en: 'Holiday Toy Giveaway', es: 'Entrega de juguetes navideños' },
    description: {
      en: 'Free toys and groceries for families. Bring an ID for each child.',
      es: 'Juguetes y alimentos gratuitos para familias. Traigan una identificación de cada niño.',
    },
    day: 12,
    time: '09:00',
    minutes: 180,
    location: 'Three Square Food Bank',
    organization: 'Three Square Food Bank',
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    kind: 'special',
    registrationUrl: 'https://www.threesquare.org/toys',
  },
  {
    title: { en: 'Gingerbread House Workshop' },
    description: { en: 'Build and decorate a gingerbread house to take home.' },
    priceNote: { en: '$10 per kit' },
    day: 13,
    time: '13:00',
    minutes: 120,
    location: 'Green Valley Library',
    organization: 'Henderson Libraries',
    ageRange: { min: 4, max: 12 },
    costTier: 'paid',
    kind: 'special',
    registrationUrl: 'https://hendersonlibraries.com/gingerbread',
  },
  {
    title: { en: 'Puppet Show' },
    description: { en: 'A puppet show for little ones.' },
    day: 14,
    time: '11:00',
    minutes: 45,
    location: 'Boulder City Library',
    organization: library,
    ageRange: { min: 2, max: 6 },
    costTier: 'free',
    kind: 'special',
    // The Editor hid this collected Event, and the Collector keeps it hidden.
    overrides: { hidden: true },
    collected: libraryEvent(1005),
  },
]

/** The date some days after a Las Vegas date: ("2026-12-30", 3) → "2027-01-02". */
const daysAfter = (date: string, days: number): string => {
  const noon = new Date(`${date}T12:00:00.000Z`)
  noon.setUTCDate(noon.getUTCDate() + days)
  return noon.toISOString().slice(0, 10)
}

/** The Spanish text of a sample Listing, leaving out what has no translation. */
const spanishOf = ({
  title,
  description,
  priceNote,
  schedule,
  hours,
}: Pick<SampleResource, 'title' | 'description' | 'priceNote' | 'schedule' | 'hours'>) =>
  Object.fromEntries(
    Object.entries({ title, description, priceNote, schedule, hours }).flatMap(([field, text]) =>
      text?.es ? [[field, text.es]] : [],
    ),
  )

/** Finds the ID of a sample record by its name, or says which one is missing. */
const idOf = <T extends { id: number }>(
  records: T[],
  match: (record: T) => boolean,
  missing: string,
): number => {
  const record = records.find(match)
  if (!record) throw new Error(missing)
  return record.id
}

/**
 * Loads the sample Organizations, Locations, Resources, and Events. Needs the reference Areas
 * and Categories.
 */
export const seedSample = async (payload: Payload): Promise<void> => {
  for (const { description, ...organization } of sampleOrganizations) {
    const created = await payload.create({
      collection: 'organizations',
      data: { ...organization, description: description.en },
      locale: 'en',
    })
    if (description.es) {
      await payload.update({
        collection: 'organizations',
        id: created.id,
        data: { description: description.es },
        locale: 'es',
      })
    }
  }

  const { docs: areas } = await payload.find({
    collection: 'areas',
    pagination: false,
    depth: 0,
  })
  for (const location of sampleLocations) {
    const area = areas.find(({ slug }) => slug === location.area)
    if (!area) throw new Error(`Sample Location ${location.name} needs the Area ${location.area}`)
    await payload.create({ collection: 'locations', data: { ...location, area: area.id } })
  }

  const [{ docs: categories }, { docs: organizations }, { docs: locations }] = await Promise.all([
    payload.find({ collection: 'categories', pagination: false, depth: 0, locale: 'en' }),
    payload.find({ collection: 'organizations', pagination: false, depth: 0 }),
    payload.find({ collection: 'locations', pagination: false, depth: 0 }),
  ])
  const descriptions: Record<string, [string, string]> = {
    'parks-playgrounds': [
      'Find playgrounds, shaded picnic spots and splash pads around the valley.',
      'Encuentra áreas de juego, mesas a la sombra y zonas de chapoteo en el valle.',
    ],
    libraries: [
      'Find a nearby library, get a library card or look for homework help.',
      'Encuentra una biblioteca cercana, saca una tarjeta o busca ayuda con las tareas.',
    ],
    'museums-attractions': [
      'Plan a family visit to a museum or explore a local attraction.',
      'Planea una visita familiar a un museo o descubre una atracción local.',
    ],
    'indoor-play': [
      'Find indoor play spaces for hot days in Las Vegas.',
      'Encuentra espacios de juego bajo techo para los días de calor en Las Vegas.',
    ],
    'sports-swim': [
      'Find pools, sports facilities and lessons for kids.',
      'Encuentra piscinas, instalaciones deportivas y clases para niños.',
    ],
    'music-arts': [
      'Explore music lessons, art workshops and family performances.',
      'Explora clases de música, talleres de arte y espectáculos familiares.',
    ],
    healthcare: [
      'Find medical and dental care for children in the Las Vegas Valley.',
      'Encuentra atención médica y dental para niños en el valle de Las Vegas.',
    ],
    'family-assistance': [
      'Look for groceries, housing support and other help for your family.',
      'Busca alimentos, apoyo para la vivienda y otra ayuda para tu familia.',
    ],
    childcare: [
      'Explore child care options near home or work.',
      'Explora opciones de cuidado infantil cerca de casa o del trabajo.',
    ],
    education: [
      'Find tutoring, school resources and learning opportunities for kids.',
      'Encuentra tutorías, recursos escolares y oportunidades de aprendizaje para niños.',
    ],
  }
  for (const { slug, id } of categories) {
    const copy = descriptions[slug]
    if (!copy) continue
    for (const locale of ['en', 'es'] as const)
      await payload.update({
        collection: 'categories',
        id,
        locale,
        data: { description: copy[locale === 'en' ? 0 : 1] },
      })
  }
  const splashPad = await payload.create({
    collection: 'amenities',
    data: { name: 'Splash pad', slug: 'splash-pad' },
  })
  await payload.update({
    collection: 'amenities',
    id: splashPad.id,
    locale: 'es',
    data: { name: 'Área de chapoteo' },
  })
  const parks = idOf(
    categories,
    (c) => c.slug === 'parks-playgrounds',
    'Sample splash pad needs Parks & Playgrounds',
  )
  await payload.update({ collection: 'categories', id: parks, data: { amenities: [splashPad.id] } })
  for (const resource of sampleResources) {
    const title = resource.title.en
    const created = await payload.create({
      collection: 'listings',
      data: {
        title,
        // The slug field would generate the same; the generated types require it.
        slug: slugify(title),
        description: resource.description.en,
        priceNote: resource.priceNote?.en,
        schedule: resource.schedule?.en,
        hours: resource.hours?.en,
        amenities: resource.splashPad
          ? [
              {
                amenity: splashPad.id,
                season: { startMonth: 5, startDay: 1, endMonth: 9, endDay: 30 },
              },
            ]
          : undefined,
        kind: resource.kind,
        categories: resource.categories.map((category) =>
          idOf(
            categories,
            ({ slug }) => slug === category,
            `Sample Resource ${title} needs the Category ${category}`,
          ),
        ),
        organization: resource.organization
          ? idOf(
              organizations,
              (org) => org.name === resource.organization,
              `Sample Resource ${title} needs the Organization ${resource.organization}`,
            )
          : undefined,
        locations: (resource.locations ?? []).map((location) =>
          idOf(
            locations,
            (l) => l.name === location,
            `Sample Resource ${title} needs the Location ${location}`,
          ),
        ),
        ageRange: fromYears(resource.ageRange),
        costTier: resource.costTier,
        website: resource.website,
        phone: resource.phone,
        source: { kind: 'hand-entered' },
        _status: 'published',
      },
      locale: 'en',
      // Keep the Translation Status the sample gives it.
      context: skipAutomaticTranslationContext,
    })
    const spanish = spanishOf(resource)
    if (Object.keys(spanish).length > 0) {
      await payload.update({
        collection: 'listings',
        id: created.id,
        data: spanish,
        locale: 'es',
        context:
          resource.spanishBy === 'automatic'
            ? automaticTranslationContext
            : skipAutomaticTranslationContext,
      })
    }
  }

  const today = dateInLasVegas(new Date())
  for (const event of sampleEvents) {
    const title = event.title.en
    const date = daysAfter(today, event.day)
    const startsAt = lasVegasTime(date, event.time)
    const data: Omit<RequiredDataFromCollectionSlug<'listings'>, 'slug'> = {
      title,
      description: event.description.en,
      priceNote: event.priceNote?.en,
      startsAt: startsAt.toISOString(),
      startsAt_tz: lasVegasTimeZone,
      endsAt: new Date(startsAt.getTime() + event.minutes * 60_000).toISOString(),
      endsAt_tz: lasVegasTimeZone,
      locations: event.location
        ? [
            idOf(
              locations,
              (l) => l.name === event.location,
              `Sample Event ${title} needs the Location ${event.location}`,
            ),
          ]
        : undefined,
      organization: event.organization
        ? idOf(
            organizations,
            (org) => org.name === event.organization,
            `Sample Event ${title} needs the Organization ${event.organization}`,
          )
        : undefined,
      ageRange: fromYears(event.ageRange),
      costTier: event.costTier,
      kind: 'event',
      eventKind: event.kind,
      categories: event.category
        ? [
            idOf(
              categories,
              (c) => c.slug === event.category,
              `Sample Event ${title} needs the Category ${event.category}`,
            ),
          ]
        : undefined,
      registrationUrl: event.registrationUrl,
      overrides: event.overrides,
      source: event.collected
        ? { kind: 'collected', collector: 'library-calendar', ...event.collected }
        : { kind: 'hand-entered' },
      _status: 'published',
    }
    const created = await payload.create({
      collection: 'listings',
      // The slug field generates the slug, numbering repeats on the same day.
      data: data as RequiredDataFromCollectionSlug<'listings'>,
      locale: 'en',
      context: skipAutomaticTranslationContext,
    })
    const spanish = spanishOf(event)
    if (Object.keys(spanish).length > 0) {
      await payload.update({
        collection: 'listings',
        id: created.id,
        data: spanish,
        locale: 'es',
        context:
          event.spanishBy === 'automatic'
            ? automaticTranslationContext
            : skipAutomaticTranslationContext,
      })
    }
  }

  payload.logger.info(
    `Seeded ${sampleOrganizations.length} sample Organizations, ${sampleLocations.length} Locations, ${sampleResources.length} Resources, and ${sampleEvents.length} Events`,
  )
}
