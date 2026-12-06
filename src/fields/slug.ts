import { sql, type PostgresAdapterArgs } from '@payloadcms/db-postgres'
import { check } from '@payloadcms/db-postgres/drizzle/pg-core'
import { ValidationError, type TextField } from 'payload'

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

type SchemaHook = NonNullable<PostgresAdapterArgs['afterSchemaInit']>[number]

/**
 * The shape `slugify` produces, checked by both Payload and Postgres: one or more lowercase
 * letters or digits (`[a-z0-9]+`), then any number of groups of a hyphen followed by more
 * letters or digits (`(-[a-z0-9]+)*`). `^` and `$` make it match the whole slug, so it can't
 * start or end with a hyphen or have two in a row. "parks-playgrounds" passes;
 * "Parks", "parks--playgrounds" and "henderson - Copy" don't.
 */
const slugFormat = '^[a-z0-9]+(-[a-z0-9]+)*$'

const defaultLocale = (localization: false | { defaultLocale: string }) =>
  localization ? localization.defaultLocale : undefined

/**
 * A URL slug shared by both languages. It is generated from the English `name` when a record
 * is created (unless one is given) and never changes after that, so published URLs keep
 * working when the name is edited. Postgres enforces that it is unique.
 *
 * When `name` is translated, a record must be created in English, or the slug would come
 * from the Spanish name for good.
 *
 * Collections using it should set `disableDuplicate`, since a copy can't reuse the slug, and
 * list their table in `slugFormatConstraints`.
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
  validate: (value: null | string | undefined) => {
    if (!value) return 'A slug is required.'
    return (
      new RegExp(slugFormat).test(value) ||
      'Use lowercase letters, numbers and single hyphens, like "parks-playgrounds".'
    )
  },
  hooks: {
    beforeValidate: [
      ({ collection, operation, value, data, originalDoc, req }) => {
        // On update, keep the stored slug, whatever the write path sends.
        if (operation === 'update') return originalDoc?.slug ?? value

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
        if (value) return value
        return typeof data?.name === 'string' ? slugify(data.name) : value
      },
    ],
  },
})

/**
 * Adds a Postgres check that each listed table's `slug` has the format `slugify` produces, so
 * writes that skip Payload's validation (seeds, `payload.db`, SQL) can't store a bad URL.
 */
export const slugFormatConstraints =
  (tables: string[]): SchemaHook =>
  ({ schema, extendTable }) => {
    for (const name of tables) {
      extendTable({
        table: schema.tables[name],
        extraConfig: (table) => ({
          slugFormat: check(
            `${name}_slug_format`,
            sql`${table.slug} ~ ${sql.raw(`'${slugFormat}'`)}`,
          ),
        }),
      })
    }
    return schema
  }
