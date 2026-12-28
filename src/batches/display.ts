import type { AgeRange, Season } from './format'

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

const ageInWords = (months: number): string =>
  months < 24 && months % 12 ? `${months} months` : String(Math.floor(months / 12))

/** An Age Range in words: "0–18", or "6 months–5" when it starts partway through a year. */
export const ageText = ({ min, max }: AgeRange): string =>
  `${ageInWords(min)}–${Math.floor(max / 12)}`
