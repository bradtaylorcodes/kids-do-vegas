import {
  validations,
  type DateFieldValidation,
  type Field,
  type NumberField,
  type SelectFieldSingleValidation,
  type TextFieldSingleValidation,
} from 'payload'

import { monthsAt } from './ages'
import { evidenceField } from './evidence'
import { lastVerifiedField } from './lastVerified'
import { slugField, type GenerateSlug } from './slug'
import { isResearched, sourceKindOf } from './sourceKind'
import { translationStatusField } from './translationStatus'
import { isWebsiteUrl } from './website'

/** The youngest and oldest child age a Listing's Age Range can cover. */
export const youngestAge = 0
export const oldestAge = monthsAt(18, 'max')

export const costTiers = [
  { label: 'Free', value: 'free' },
  { label: 'Paid', value: 'paid' },
] as const

export const sourceKinds = [
  { label: 'Hand-entered', value: 'hand-entered' },
  { label: 'Collected', value: 'collected' },
  { label: 'Researched', value: 'researched' },
] as const

/** What a researched Listing's facts were checked against, as visitors are told. */
export const checkedAgainst = [
  { label: 'Official website', value: 'official-website' },
  { label: 'City data', value: 'city-data' },
] as const

const isCollected = (source: unknown): boolean => sourceKindOf(source) === 'collected'

const importOnlyMessage = 'Only the import can make a Listing researched.'

/** Requires a Source field when the Listing is collected. */
const neededWhenCollected =
  (message: string): TextFieldSingleValidation =>
  (value, { siblingData }) =>
    !isCollected(siblingData) || Boolean(value) || message

const ageLimitsMessage = `Enter a whole number of months from ${youngestAge} to ${oldestAge}.`

const isAge = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= youngestAge && value <= oldestAge

const ageField = (name: 'min' | 'max', label: string): NumberField => ({
  name,
  label,
  type: 'number',
  required: true,
  min: youngestAge,
  max: oldestAge,
  index: true,
  admin: { step: 1, width: '50%', components: { Field: '/components/admin/AgeInput#AgeInput' } },
  validate: (value: null | number | undefined, { siblingData }) => {
    if (value === null || value === undefined) return 'This field is required.'
    if (!isAge(value)) return ageLimitsMessage
    const { min } = siblingData as { min?: unknown }
    if (name === 'max' && isAge(min) && value < min) {
      return 'The oldest age must be the same as or older than the youngest age.'
    }
    return true
  },
})

/**
 * Fields shared by every Listing, including collected Events. Field
 * validation covers every write path that runs Payload (the admin, Collectors, seeds), but
 * not drafts, which skip it; Postgres also checks the Age Range and a collected Source
 * (`listingConstraints`).
 *
 * The slug comes from the title, unless `generateSlug` builds it.
 */
export const listingFields = ({ generateSlug }: { generateSlug?: GenerateSlug } = {}): Field[] => [
  {
    name: 'title',
    type: 'text',
    required: true,
    localized: true,
  },
  {
    name: 'description',
    type: 'textarea',
    localized: true,
  },
  slugField({ from: 'title', generate: generateSlug }),
  {
    name: 'ageRange',
    label: 'Age Range',
    type: 'group',
    admin: {
      description: `The youngest and oldest child age this suits, from birth through age 18. 0–227 months is All Ages.`,
    },
    fields: [
      {
        type: 'row',
        fields: [ageField('min', 'Youngest age'), ageField('max', 'Oldest age')],
      },
    ],
  },
  {
    name: 'costTier',
    index: true,
    label: 'Cost Tier',
    type: 'select',
    required: true,
    options: [...costTiers],
  },
  {
    name: 'priceNote',
    label: 'Price Note',
    type: 'text',
    localized: true,
    admin: { description: 'Price details, like "$5 per child, under 2 free".' },
  },
  {
    // A relationship picker searches its options as the Editor types.
    name: 'organization',
    type: 'relationship',
    relationTo: 'organizations',
  },
  {
    name: 'source',
    type: 'group',
    admin: { position: 'sidebar' },
    fields: [
      {
        name: 'kind',
        type: 'select',
        required: true,
        defaultValue: 'hand-entered',
        options: [...sourceKinds],
      },
      {
        name: 'collector',
        label: 'Collector',
        type: 'text',
        admin: {
          condition: (_, siblingData) => isCollected(siblingData),
          description: 'The Collector that keeps this up to date.',
        },
        validate: neededWhenCollected('A collected Listing needs its Collector.'),
      },
      {
        name: 'sourceId',
        label: 'ID at the Source',
        type: 'text',
        admin: {
          condition: (_, siblingData) => isCollected(siblingData) || isResearched(siblingData),
          description:
            'How a Collector or the research import finds this again. Changing it can cause a duplicate.',
        },
        validate: neededWhenCollected('A collected Listing needs the ID its Source gives it.'),
      },
      {
        name: 'url',
        label: 'Source URL',
        type: 'text',
        admin: { description: 'Where this came from. Required when collected.' },
        validate: ((value, { siblingData }) => {
          if (!value) {
            return !isCollected(siblingData) || 'A collected Listing needs its Source URL.'
          }
          return (
            isWebsiteUrl(value) ||
            'Enter a full web address starting with https://, like "https://lvccld.org".'
          )
        }) satisfies TextFieldSingleValidation,
      },
      {
        name: 'checkedOn',
        label: 'Checked Date',
        type: 'date',
        admin: {
          condition: (_, siblingData) => isResearched(siblingData),
          readOnly: true,
          date: { pickerAppearance: 'dayOnly', displayFormat: 'MMM d, yyyy' },
          description:
            'The day the sources were read. Visitors see it. It doesn’t mean a person checked this.',
        },
        validate: ((value, options) =>
          isResearched(options.siblingData) && !value
            ? importOnlyMessage
            : validations.date(value, options)) satisfies DateFieldValidation,
      },
      {
        name: 'checkedAgainst',
        label: 'Checked against',
        type: 'select',
        options: [...checkedAgainst],
        admin: {
          condition: (_, siblingData) => isResearched(siblingData),
          readOnly: true,
        },
        validate: ((value, options) =>
          isResearched(options.siblingData) && !value
            ? importOnlyMessage
            : validations.select(value, options)) satisfies SelectFieldSingleValidation,
      },
    ],
  },
  evidenceField(),
  lastVerifiedField(),
  translationStatusField(),
]
