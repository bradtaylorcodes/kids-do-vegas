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

const exactAge = (months: number): string =>
  months < 24 ? `${months} months` : `${Math.floor(months / 12)} years ${months % 12} months`

/** An Age Range in words: "0–18", or "6 months–5" when it starts partway through a year. */
export const ageText = ({ min, max }: AgeRange): string => {
  // A plain number is a whole year: from a birthday, or through its 11th month. Under a year,
  // only months make sense.
  const from = min % 12 === 0 ? min / 12 : exactAge(min)
  const through = max % 12 === 11 && max > 11 ? Math.floor(max / 12) : exactAge(max)
  return `${from}–${through}`
}

export const factLabels: Record<Fact['field'], string> = {
  title: 'Name',
  organization: 'Organization',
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

export const costText = (costTier: 'free' | 'paid'): string =>
  costTier === 'free' ? 'Free' : 'Paid'

/** Says a fact wasn't quoted from a source: a rule filled it in, or the Editor decided it. */
export const ruleNote = (rule: string | null | undefined): string => {
  if (!rule) return ''
  return rule === 'editor-decided' ? ' (your decision)' : ' (by rule)'
}

/** A fact's value in words. */
export const factText = (fact: Fact): string => {
  switch (fact.field) {
    case 'costTier':
      return costText(fact.value)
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
