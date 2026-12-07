import type { Payload } from 'payload'

import { slugify } from '../fields/slug'
import type { Resource } from '../payload-types'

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

interface SampleResource {
  title: Translated
  description: Translated
  priceNote?: Translated
  schedule?: Translated
  /** A Category slug. */
  category: string
  /** An Organization name. */
  organization?: string
  /** Location names. None makes the Resource Valley-wide. */
  locations?: string[]
  ageRange: Resource['ageRange']
  costTier: Resource['costTier']
  website?: string
  phone?: string
}

/**
 * Sample Resources covering the edge cases: Valley-wide ones, All Ages ones, every Cost
 * Tier, several Locations, and some with no Spanish text.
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
    category: 'libraries',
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
    category: 'libraries',
    organization: 'Henderson Libraries',
    locations: ['Green Valley Library'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://hendersonlibraries.com',
  },
  {
    title: { en: 'Boulder City Library' },
    description: { en: 'The public library in Boulder City.' },
    category: 'libraries',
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
    category: 'family-assistance',
    organization: 'Three Square Food Bank',
    locations: ['Three Square Food Bank'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://www.threesquare.org',
  },
  {
    title: { en: 'Nevada 211', es: 'Nevada 211' },
    description: {
      en: 'A free helpline for food, housing, childcare and other help, open every day.',
      es: 'Una línea de ayuda gratuita para comida, vivienda, cuidado infantil y más, abierta todos los días.',
    },
    schedule: { en: 'Every day, 24 hours', es: 'Todos los días, las 24 horas' },
    category: 'family-assistance',
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
    website: 'https://www.nevada211.org',
    phone: '211',
  },
  {
    title: { en: 'Online Tutoring' },
    description: { en: 'Free live tutoring online with a library card, for grades K–12.' },
    category: 'childcare-education',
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
    category: 'museums-attractions',
    organization: 'Discovery Children’s Museum',
    locations: ['Discovery Children’s Museum'],
    ageRange: { min: 0, max: 12 },
    costTier: 'paid',
    website: 'https://discoverykidslv.org',
    phone: '702-555-0104',
  },
  {
    title: { en: 'Cornerstone Park', es: 'Parque Cornerstone' },
    description: {
      en: 'A big park with a lake, a splash pad, and playgrounds for little kids and big kids.',
      es: 'Un parque grande con lago, área de chapoteo y juegos para niños pequeños y grandes.',
    },
    schedule: { en: 'Daily, 6am to 11pm', es: 'Todos los días, de 6am a 11pm' },
    category: 'parks-playgrounds',
    locations: ['Cornerstone Park'],
    ageRange: { min: 0, max: 18 },
    costTier: 'free',
  },
  {
    title: { en: 'Pavilion Center Pool Open Swim' },
    description: { en: 'An indoor pool with open swim for families.' },
    priceNote: { en: '$2 per child, $3 per adult' },
    category: 'sports-swim',
    locations: ['Pavilion Center Pool'],
    ageRange: { min: 0, max: 18 },
    costTier: 'low-cost',
    phone: '702-555-0105',
  },
  {
    title: { en: 'Teen Makerspace', es: 'Espacio creativo para adolescentes' },
    description: {
      en: 'Music recording, 3D printing and art supplies for teens.',
      es: 'Grabación de música, impresión 3D y materiales de arte para adolescentes.',
    },
    priceNote: { en: 'Small fee for 3D printing', es: 'Pequeño costo por impresión 3D' },
    category: 'music-arts',
    organization: 'Las Vegas-Clark County Library District',
    locations: ['Clark County Library'],
    ageRange: { min: 13, max: 18 },
    costTier: 'low-cost',
  },
]

/** The Spanish text of a sample Resource, leaving out what has no translation. */
const spanishOf = ({ title, description, priceNote, schedule }: SampleResource) =>
  Object.fromEntries(
    Object.entries({ title, description, priceNote, schedule }).flatMap(([field, text]) =>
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
 * Loads the sample Organizations, Locations, and Resources. Needs the reference Areas and
 * Categories.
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
  for (const resource of sampleResources) {
    const name = resource.title.en
    const created = await payload.create({
      collection: 'resources',
      data: {
        title: name,
        // The slug field would generate the same; the generated types require it.
        slug: slugify(name),
        description: resource.description.en,
        priceNote: resource.priceNote?.en,
        schedule: resource.schedule?.en,
        category: idOf(
          categories,
          ({ slug }) => slug === resource.category,
          `Sample Resource ${name} needs the Category ${resource.category}`,
        ),
        organization: resource.organization
          ? idOf(
              organizations,
              (org) => org.name === resource.organization,
              `Sample Resource ${name} needs the Organization ${resource.organization}`,
            )
          : undefined,
        locations: (resource.locations ?? []).map((location) =>
          idOf(
            locations,
            (l) => l.name === location,
            `Sample Resource ${name} needs the Location ${location}`,
          ),
        ),
        ageRange: resource.ageRange,
        costTier: resource.costTier,
        website: resource.website,
        phone: resource.phone,
        source: { kind: 'hand-entered' },
        _status: 'published',
      },
      locale: 'en',
    })
    const spanish = spanishOf(resource)
    if (Object.keys(spanish).length > 0) {
      await payload.update({
        collection: 'resources',
        id: created.id,
        data: spanish,
        locale: 'es',
      })
    }
  }

  payload.logger.info(
    `Seeded ${sampleOrganizations.length} sample Organizations, ${sampleLocations.length} Locations, and ${sampleResources.length} Resources`,
  )
}
