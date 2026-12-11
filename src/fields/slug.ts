import {
  ValidationError,
  type CollectionSlug,
  type PayloadRequest,
  type TextField,
  type TypedLocale,
} from 'payload'

/**
 * Turns a name into a URL slug: "Parks & Playgrounds" → "parks-playgrounds",
 * "Niños' Museum" → "ninos-museum".
 */
export const slugify = (value: string): string =>
  value
    // Split each accented letter into the plain letter plus a separate accent mark: "ñ" → "n" + "~".
    .normalize('NFKD')
    // Delete those accent marks. U+0300–U+036F is the Unicode block of combining accents.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // Delete apostrophes, straight or curly, so "Kid's" becomes "kids" rather than "kid-s".
    .replace(/['’]/g, '')
    // Replace each run of anything other than a letter or digit with one hyphen:
    // " & " in "parks & playgrounds" becomes "-".
    .replace(/[^a-z0-9]+/g, '-')
    // Trim hyphens left at the start or end by leading or trailing punctuation: "-libraries-".
    .replace(/^-+|-+$/g, '')

/**
 * The shape `slugify` produces, checked when a slug is given on create: one or more lowercase
 * letters or digits (`[a-z0-9]+`), then any number of groups of a hyphen followed by more
 * letters or digits (`(-[a-z0-9]+)*`). `^` and `$` make it match the whole slug, so it can't
 * start or end with a hyphen or have two in a row. "parks-playgrounds" passes;
 * "Parks", "parks--playgrounds" and "henderson - Copy" don't.
 */
const slugFormat = /^[a-z0-9]+(-[a-z0-9]+)*$/

const defaultLocale = (localization: false | { defaultLocale: string }) =>
  localization ? localization.defaultLocale : undefined

/**
 * Whether any revision of the record was ever published. Saving a draft only adds a revision,
 * so the revisions, not the record's current status, say whether its URL has gone live.
 */
const hasBeenPublished = async (
  req: PayloadRequest,
  collection: CollectionSlug,
  id: number | string,
): Promise<boolean> => {
  const { totalDocs } = await req.payload.countVersions({
    collection,
    where: { parent: { equals: id }, 'version._status': { equals: 'published' } },
    req,
  })
  return totalDocs > 0
}

/** The English value of a record's field, from its latest draft, as `{ [field]: value }`. */
const englishValueOf = async (
  req: PayloadRequest,
  collection: CollectionSlug,
  id: number | string,
  field: string,
): Promise<Record<string, unknown>> => {
  const english = await req.payload.findByID({
    collection,
    id,
    draft: true,
    depth: 0,
    locale: defaultLocale(req.payload.config.localization) as TypedLocale | undefined,
    fallbackLocale: false,
    overrideAccess: true,
    req,
  })
  return { [field]: (english as unknown as Record<string, unknown>)[field] }
}

/**
 * The first slug not used by another record of the collection: `base`, then `base-2`,
 * `base-3`, and so on. Postgres still refuses a duplicate if two saves race.
 */
export const firstFreeSlug = async ({
  req,
  collection,
  base,
  exceptId,
}: {
  req: PayloadRequest
  collection: CollectionSlug
  base: string
  exceptId?: number | string
}): Promise<string> => {
  const { docs } = await req.payload.find({
    collection,
    where: {
      slug: { contains: base },
      ...(exceptId === undefined ? {} : { id: { not_equals: exceptId } }),
    },
    select: { slug: true },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const taken = new Set(docs.map((doc) => (doc as { slug?: unknown }).slug))
  if (!taken.has(base)) return base
  let suffix = 2
  while (taken.has(`${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}

/**
 * Builds a slug from a record's data (what is being saved over what is stored), or returns
 * undefined when the data can't make one yet.
 */
export type GenerateSlug = (args: {
  data: Record<string, unknown>
  req: PayloadRequest
  collection: CollectionSlug
  id?: number | string
}) => Promise<string | undefined> | string | undefined

const slugifyField =
  (from: string): GenerateSlug =>
  ({ data }) => {
    const source = data[from]
    return typeof source === 'string' && slugify(source) ? slugify(source) : undefined
  }

/**
 * A URL slug shared by both languages. It is generated from the English `from` field (`name`
 * unless given), or by `generate`, when a record is created (unless a slug is given). In a
 * collection with drafts, it is regenerated on each English save until the record is first
 * published. After that it never changes, so published URLs keep working when the name or
 * title is edited. Postgres enforces that it is unique.
 *
 * When the `from` field is translated, a record must be created in English, or the slug would
 * come from the Spanish text for good.
 *
 * Collections using it should set `disableDuplicate`, since a copy can't reuse the slug.
 */
export const slugField = ({
  from = 'name',
  generate = slugifyField(from),
}: {
  from?: string
  generate?: GenerateSlug
} = {}): TextField => ({
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: {
    position: 'sidebar',
    readOnly: true,
    description: `Generated from the English ${from}. Once published, it stays the same when the ${from} changes.`,
  },
  validate: (value: null | string | undefined) => {
    if (!value) return 'A slug is required.'
    return (
      slugFormat.test(value) ||
      'Use lowercase letters, numbers and single hyphens, like "parks-playgrounds".'
    )
  },
  hooks: {
    beforeValidate: [
      async ({ collection, operation, value, data, originalDoc, req }) => {
        const generated = (english: Record<string, unknown> = {}) =>
          generate({
            data: { ...originalDoc, ...data, ...english },
            req,
            collection: collection!.slug,
            id: originalDoc?.id,
          })
        const sourceField = collection?.fields.find((f) => 'name' in f && f.name === from)
        const sourceIsTranslated = Boolean(
          sourceField && 'localized' in sourceField && sourceField.localized,
        )
        const inOtherLanguage =
          sourceIsTranslated &&
          Boolean(req.locale) &&
          req.locale !== defaultLocale(req.payload.config.localization)

        if (operation === 'update' && originalDoc?.slug) {
          // Keep the stored slug, whatever the write path sends, unless the record is a draft
          // that has never been published: its URL isn't live yet, so it follows the title.
          const followsTitle =
            Boolean(collection?.versions?.drafts) &&
            !(await hasBeenPublished(req, collection!.slug, originalDoc.id))
          if (!followsTitle) return originalDoc.slug
          // In another language it still follows the English title, and any other field the
          // slug uses, like an Event's start date, which isn't translated.
          const english = inOtherLanguage
            ? await englishValueOf(req, collection!.slug, originalDoc.id, from)
            : {}
          return (await generated(english)) ?? originalDoc.slug
        }

        if (operation === 'create') {
          if (inOtherLanguage) {
            throw new ValidationError({
              collection: collection?.slug,
              errors: [
                {
                  path: from,
                  message: `Create this in English first, then add the Spanish ${from}.`,
                },
              ],
            })
          }
          if (value) return value
        } else if (inOtherLanguage) {
          // A draft saved before it had a title has no slug yet. Leave it empty until it is
          // saved in English, so it comes from the English text.
          return null
        }
        // Creating without a slug, or an English save of a draft that has none yet.
        return (await generated()) ?? value
      },
    ],
  },
})
