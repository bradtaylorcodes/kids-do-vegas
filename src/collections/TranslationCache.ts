import type { CollectionConfig } from 'payload'

/**
 * Translations already made, so identical English text is never sent to the Translator twice.
 * Keyed by a hash of the English fields, model and instructions (`translationCacheKey`). Internal
 * only: no one reads it through the API or the admin, and no public page shows it, so it has no
 * revalidation hook. Only automatic translation, which overrides access, reads and writes it.
 */
export const TranslationCache: CollectionConfig = {
  slug: 'translation-cache',
  labels: { singular: 'Cached Translation', plural: 'Translation Cache' },
  admin: { hidden: true },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'model', type: 'text', required: true },
    { name: 'spanish', type: 'json', required: true },
  ],
}
