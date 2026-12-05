import { ValidationError, type TextField } from 'payload'

/** "Parks & Playgrounds" → "parks-playgrounds". Accents are dropped: "Niños" → "ninos". */
export const slugify = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // combining accents left by NFKD
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const defaultLocale = (localization: false | { defaultLocale: string }) =>
  localization ? localization.defaultLocale : undefined

/**
 * A URL slug shared by both languages. It is generated from the English `name` when a record
 * is created (unless one is given) and never changes after that, so published URLs keep
 * working when the name is edited. Postgres enforces that it is unique.
 *
 * When `name` is translated, a record must be created in English, or the slug would come
 * from the Spanish name for good.
 */
export const slugField = (): TextField => ({
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: {
    position: 'sidebar',
    readOnly: true,
    description: 'Generated from the English name. It stays the same when the name changes.',
  },
  hooks: {
    beforeValidate: [
      ({ collection, operation, value, data, originalDoc, req }) => {
        // On update, keep the stored slug, whatever the write path sends.
        if (operation === 'update') return originalDoc?.slug ?? value
        if (value) return value

        const nameField = collection?.fields.find((f) => 'name' in f && f.name === 'name')
        const nameIsTranslated = Boolean(
          nameField && 'localized' in nameField && nameField.localized,
        )
        if (
          nameIsTranslated &&
          req.locale &&
          req.locale !== defaultLocale(req.payload.config.localization)
        ) {
          throw new ValidationError({
            collection: collection?.slug,
            errors: [
              { path: 'name', message: 'Create this in English first, then add the Spanish name.' },
            ],
          })
        }
        return typeof data?.name === 'string' ? slugify(data.name) : value
      },
    ],
  },
})
