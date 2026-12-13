import { APIError, type FieldHook, type SelectField } from 'payload'

import { lockLatestListingVersion } from './latestListingVersion'

export const translationStatuses = [
  { label: 'Not translated', value: 'not-translated' },
  { label: 'Automatic', value: 'automatic' },
  { label: 'Edited', value: 'edited' },
] as const

export type TranslationStatus = (typeof translationStatuses)[number]['value']

const automaticTranslationKey = 'automaticTranslation'

/**
 * Pass as a write's `context` when automatic translation (M2) writes a Listing's Spanish text:
 * the Listing becomes Automatic, or the write is refused if the Editor has edited its Spanish.
 */
export const automaticTranslationContext = { [automaticTranslationKey]: true }

const spanish = 'es'

/** Empty text and no text are the same. */
const textOf = (value: unknown): unknown => (value === '' || value === undefined ? null : value)

/** The Spanish value a write sends for a field, or undefined when it sends none. */
const spanishSent = (locale: string | undefined, value: unknown): unknown => {
  if (locale === spanish) return value
  if (locale === 'all' && value && typeof value === 'object' && spanish in value) {
    return (value as Record<string, unknown>)[spanish]
  }
  return undefined
}

/** The stored Spanish value of a field, from a document with every locale. */
const spanishStored = (value: unknown): unknown =>
  value && typeof value === 'object' ? (value as Record<string, unknown>)[spanish] : undefined

const setStatus: FieldHook = async ({
  collection,
  context,
  data,
  operation,
  originalDoc,
  req,
  siblingDocWithLocales,
}) => {
  const id = originalDoc?.id as number | string | undefined
  const latest =
    operation === 'update' && collection && id !== undefined
      ? await lockLatestListingVersion(req, collection.slug, id)
      : undefined
  const current = (latest?.translationStatus ??
    originalDoc?.translationStatus ??
    'not-translated') as TranslationStatus

  const translatable = (collection?.flattenedFields ?? []).filter(
    (field) => 'localized' in field && field.localized,
  )
  const changesSpanish = translatable.some(({ name }) => {
    const sent = spanishSent(req.locale ?? undefined, data?.[name])
    if (sent === undefined) return false
    return textOf(sent) !== textOf(spanishStored(siblingDocWithLocales?.[name]))
  })

  // Restoring a version brings back its Spanish, so bring back the status that went with it.
  if (context.isRestoringVersion) {
    return (data?.translationStatus as TranslationStatus | undefined) ?? current
  }
  if (context[automaticTranslationKey]) {
    if (current === 'edited') {
      throw new APIError(
        'The Editor has edited this Listing’s Spanish, so automatic translation can’t change it.',
        409,
      )
    }
    return 'automatic'
  }
  return changesSpanish ? 'edited' : current
}

/**
 * Where a Listing's Spanish text stands. Never set directly: it starts as Not translated,
 * becomes Edited when a save changes any Spanish text, comes back with a restored version's
 * Spanish, and becomes Automatic only when
 * automatic translation writes with `automaticTranslationContext`, which never overwrites
 * Edited.
 */
export const translationStatusField = (): SelectField => ({
  name: 'translationStatus',
  label: 'Translation Status',
  type: 'select',
  defaultValue: 'not-translated',
  options: [...translationStatuses],
  admin: {
    position: 'sidebar',
    readOnly: true,
    description:
      'Where the Spanish text stands. Saving a change to any Spanish field makes it Edited, and automatic translation never changes Edited text.',
  },
  hooks: { beforeChange: [setStatus] },
})
