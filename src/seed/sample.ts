import type { Payload } from 'payload'

/**
 * Sample Organizations for local development and CI, for the sample Resources and Events
 * to use later. Never loaded in previews or production. Phone numbers are fictional.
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
]

/** Loads the sample Organizations and Locations. Needs the reference Areas. */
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

  payload.logger.info(
    `Seeded ${sampleOrganizations.length} sample Organizations and ${sampleLocations.length} Locations`,
  )
}
