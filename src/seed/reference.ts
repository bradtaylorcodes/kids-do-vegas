import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
} from 'payload'

import { idOf } from '../fields/classification'

/** The launch Areas (PRD §7). Area names are not translated. */
export const referenceAreas = [
  { slug: 'downtown-central', name: 'Downtown/Central' },
  { slug: 'henderson', name: 'Henderson' },
  { slug: 'summerlin', name: 'Summerlin' },
  { slug: 'northwest', name: 'Northwest' },
  { slug: 'north-las-vegas', name: 'North Las Vegas' },
  { slug: 'southwest-enterprise', name: 'Southwest/Enterprise' },
  { slug: 'east', name: 'East' },
  { slug: 'boulder-city', name: 'Boulder City' },
  { slug: 'day-trips', name: 'Day Trips' },
]

/** The launch Categories (PRD §10), with their Spanish names. */
export const referenceCategories = [
  {
    directories: 'outings' as const,
    slug: 'parks-playgrounds',
    name: { en: 'Parks & Playgrounds', es: 'Parques y áreas de juego' },
  },
  {
    directories: 'outings' as const,
    slug: 'libraries',
    name: { en: 'Libraries', es: 'Bibliotecas' },
  },
  {
    directories: 'outings' as const,
    slug: 'museums-attractions',
    name: { en: 'Museums & Attractions', es: 'Museos y atracciones' },
  },
  {
    directories: 'outings' as const,
    slug: 'indoor-play',
    name: { en: 'Indoor Play', es: 'Juegos bajo techo' },
  },
  {
    directories: 'outings' as const,
    slug: 'sports-swim',
    name: { en: 'Sports & Swim', es: 'Deportes y natación' },
  },
  {
    directories: 'outings' as const,
    slug: 'music-arts',
    name: { en: 'Music & Arts', es: 'Música y artes' },
  },
  { directories: 'family' as const, slug: 'healthcare', name: { en: 'Healthcare', es: 'Salud' } },
  {
    directories: 'family' as const,
    slug: 'family-assistance',
    name: { en: 'Family Assistance', es: 'Ayuda para familias' },
  },
  {
    directories: 'family' as const,
    slug: 'childcare',
    name: { en: 'Childcare', es: 'Cuidado infantil' },
  },
  {
    directories: 'family' as const,
    slug: 'education',
    name: { en: 'Education', es: 'Educación' },
  },
]

/** The Amenities the Editor approved (#96), with their Spanish names, by Category. */
export const referenceAmenities = [
  { slug: 'playground', name: { en: 'Playground', es: 'Juegos infantiles' } },
  { slug: 'splash-pad', name: { en: 'Splash pad', es: 'Área de chapoteo' } },
  { slug: 'restrooms', name: { en: 'Restrooms', es: 'Baños' } },
  {
    slug: 'shaded-play-area',
    name: { en: 'Shaded play area', es: 'Área de juegos con sombra' },
  },
  { slug: 'picnic-area', name: { en: 'Picnic area', es: 'Área de picnic' } },
  { slug: 'sports-fields', name: { en: 'Sports fields', es: 'Campos deportivos' } },
  { slug: 'sports-courts', name: { en: 'Sports courts', es: 'Canchas deportivas' } },
  { slug: 'skate-park', name: { en: 'Skate park', es: 'Parque de patinetas' } },
  { slug: 'walking-trail', name: { en: 'Walking trail', es: 'Sendero para caminar' } },
  { slug: 'dog-park', name: { en: 'Dog park', es: 'Parque para perros' } },
  { slug: 'swimming-pool', name: { en: 'Swimming pool', es: 'Piscina' } },
  { slug: 'fishing-pond', name: { en: 'Fishing pond', es: 'Estanque para pescar' } },
].map((amenity) => ({ ...amenity, category: 'parks-playgrounds' }))

/** Finds a record by slug, read in Spanish without falling back to English. */
const findInSpanishBySlug = async (
  payload: Payload,
  collection: 'areas' | 'categories' | 'amenities',
  slug: string,
) => {
  const { docs } = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    locale: 'es',
    fallbackLocale: false,
    limit: 1,
    depth: 0,
  })
  return docs[0]
}

/**
 * Creates any missing Amenity and allows it in its Category. An Amenity the Editor removed from
 * a Category stays removed: the two are only linked when either one is new. Everything is saved
 * together, so a failure can't leave an Amenity that no Category allows.
 */
const seedAmenities = async (payload: Payload, newCategories: Set<string>): Promise<void> => {
  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  try {
    const toLink = new Map<string, number[]>()
    for (const { slug, name, category } of referenceAmenities) {
      const existing = await findInSpanishBySlug(payload, 'amenities', slug)
      let id = existing?.id
      if (!id) {
        const created = await payload.create({
          collection: 'amenities',
          data: { slug, name: name.en },
          locale: 'en',
          req,
        })
        id = created.id
        payload.logger.info(`Seeded Amenity ${name.en}`)
      }
      if (!existing?.name) {
        await payload.update({
          collection: 'amenities',
          id,
          data: { name: name.es },
          locale: 'es',
          req,
        })
      }
      if (!existing || newCategories.has(category)) {
        toLink.set(category, [...(toLink.get(category) ?? []), id])
      }
    }
    for (const [slug, ids] of toLink) {
      const {
        docs: [category],
      } = await payload.find({
        collection: 'categories',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 0,
        req,
      })
      const allowed = (category.amenities ?? []).map(idOf)
      await payload.update({
        collection: 'categories',
        id: category.id,
        data: { amenities: [...new Set([...allowed, ...ids])] },
        locale: 'en',
        req,
      })
    }
    await commitTransaction(req)
  } catch (error) {
    await killTransaction(req)
    throw error
  }
}

/**
 * Creates any launch Area, Category or Amenity that is missing, matching by slug, and fills in
 * a missing Spanish Category or Amenity name. Records that already exist keep the Editor's
 * edits, so it is safe to run on every deploy and as part of `pnpm seed`.
 */
export const seedReference = async (payload: Payload): Promise<void> => {
  for (const area of referenceAreas) {
    if (await findInSpanishBySlug(payload, 'areas', area.slug)) continue
    await payload.create({ collection: 'areas', data: area })
    payload.logger.info(`Seeded Area ${area.name}`)
  }

  const newCategories = new Set<string>()
  for (const { slug, name, directories } of referenceCategories) {
    let category = await findInSpanishBySlug(payload, 'categories', slug)
    if (!category) {
      category = await payload.create({
        collection: 'categories',
        data: { slug, name: name.en, directories },
        locale: 'en',
      })
      newCategories.add(slug)
      payload.logger.info(`Seeded Category ${name.en}`)
    } else if (category.name) {
      continue // Already has a Spanish name, possibly edited by the Editor.
    }
    await payload.update({
      collection: 'categories',
      id: category.id,
      data: { name: name.es },
      locale: 'es',
    })
  }

  await seedAmenities(payload, newCategories)
}
