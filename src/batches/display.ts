import type { AgeRange, Fact, Season } from './format'

const monthDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/** A season in words: "May 1 – Sep 30". */
export const seasonText = ({ startMonth, startDay, endMonth, endDay }: Season): string =>
  [
    [startMonth, startDay],
    [endMonth, endDay],
  ]
    .map(([month, day]) => monthDay.format(Date.UTC(2000, month - 1, day)))
    .join(' – ')

const ageInWords = (months: number): string => {
  if (months % 12 === 0) return String(months / 12)
  if (months < 24) return `${months} months`
  return `${Math.floor(months / 12)} years ${months % 12} months`
}

/** An Age Range in words: "0–18", or "6 months–5" when it starts partway through a year. */
export const ageText = ({ min, max }: AgeRange): string => {
  // Through 5 years 11 months is all of age 5. Under a year, only months make sense.
  const wholeYear = max % 12 === 11 && max > 11
  return `${ageInWords(min)}–${wholeYear ? Math.floor(max / 12) : ageInWords(max)}`
}

export const factLabels: Record<Fact['field'], string> = {
  title: 'Name',
  address: 'Address',
  phone: 'Phone',
  hours: 'Hours',
  schedule: 'Schedule',
  priceNote: 'Price Note',
  costTier: 'Cost',
  ageRange: 'Ages',
  season: 'Season',
  amenity: 'Amenity',
}

/** A fact's value in words. */
export const factText = (fact: Fact): string => {
  switch (fact.field) {
    case 'costTier':
      return fact.value === 'free' ? 'Free' : 'Paid'
    case 'ageRange':
      return ageText(fact.value)
    case 'season':
      return seasonText(fact.value)
    case 'amenity':
      return fact.season ? `${fact.value} (${seasonText(fact.season)})` : fact.value
    default:
      return fact.value
  }
}
