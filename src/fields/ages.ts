export const monthsAt = (years: number, end: 'min' | 'max') => years * 12 + (end === 'max' ? 11 : 0)
export const fromYears = ({ min, max }: { min: number; max: number }) => ({
  min: monthsAt(min, 'min'),
  max: monthsAt(max, 'max'),
})
