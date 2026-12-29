export const monthsAt = (years: number, end: 'min' | 'max') => years * 12 + (end === 'max' ? 11 : 0)
export const fromYears = ({ min, max }: { min: number; max: number }) => ({
  min: monthsAt(min, 'min'),
  max: monthsAt(max, 'max'),
})

/** Existing Directory cards use whole years. */
export const toYears = ({ min, max }: { min: number; max: number }) => ({
  min: Math.floor(min / 12),
  max: Math.floor(max / 12),
})

/** Age Groups as ranges of whole months, matched by overlap with a Listing's range. */
export const ageGroups = [
  { key: 'baby', min: 0, max: 11 },
  { key: 'toddler', min: 12, max: 35 },
  { key: 'preschool', min: 36, max: 59 },
  { key: 'elementary', min: 60, max: 119 },
  { key: 'tween', min: 120, max: 155 },
  { key: 'teen', min: 156, max: 227 },
] as const

export type AgeGroup = (typeof ageGroups)[number]
