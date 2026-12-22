import type { Payload } from 'payload'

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

/** Finds a record by slug, read in Spanish without falling back to English. */
const findInSpanishBySlug = async (
  payload: Payload,
  collection: 'areas' | 'categories',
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
 * Creates any launch Area or Category that is missing, matching by slug, and fills in a
 * missing Spanish Category name. Records that already exist keep the Editor's edits, so it
 * is safe to run on every deploy and as part of `pnpm seed`.
 */
export const seedReference = async (payload: Payload): Promise<void> => {
  for (const area of referenceAreas) {
    if (await findInSpanishBySlug(payload, 'areas', area.slug)) continue
    await payload.create({ collection: 'areas', data: area })
    payload.logger.info(`Seeded Area ${area.name}`)
  }

  for (const { slug, name, directories } of referenceCategories) {
    let category = await findInSpanishBySlug(payload, 'categories', slug)
    if (!category) {
      category = await payload.create({
        collection: 'categories',
        data: { slug, name: name.en, directories },
        locale: 'en',
      })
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
}
