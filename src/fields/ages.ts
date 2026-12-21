export const monthsAt = (years: number, end: 'min' | 'max') => years * 12 + (end === 'max' ? 11 : 0)
export const fromYears = ({ min, max }: { min: number; max: number }) => ({
  min: monthsAt(min, 'min'),
  max: monthsAt(max, 'max'),
})

/** Existing Directory cards and Age Group filters use whole years. */
export const toYears = ({ min, max }: { min: number; max: number }) => ({
  min: Math.floor(min / 12),
  max: Math.floor(max / 12),
})
