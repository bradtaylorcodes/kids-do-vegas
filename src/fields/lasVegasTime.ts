/** Every Event time is entered and stored in Las Vegas time. */
export const lasVegasTimeZone = 'America/Los_Angeles'

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: lasVegasTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The Las Vegas calendar date of an instant, like "2026-12-03". */
export const dateInLasVegas = (instant: Date | string): string =>
  dateFormat.format(new Date(instant))

/**
 * A date like "2026-12-03" stored at noon UTC, so it reads the same in any US time zone, the
 * way the admin's day-only date picker stores a date.
 */
export const dayOnly = (date: string): string => `${date}T12:00:00.000Z`

/** The date some days after a Las Vegas date: ("2026-12-30", 3) → "2027-01-02". */
export const daysAfter = (date: string, days: number): string => {
  const noon = new Date(`${date}T12:00:00.000Z`)
  noon.setUTCDate(noon.getUTCDate() + days)
  return noon.toISOString().slice(0, 10)
}

const offsetFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: lasVegasTimeZone,
  timeZoneName: 'longOffset',
})

/** Las Vegas's offset from UTC at an instant, in minutes: -480 in winter, -420 in summer. */
const offsetMinutes = (instant: Date): number => {
  const name = offsetFormat.formatToParts(instant).find((p) => p.type === 'timeZoneName')?.value
  const match = name?.match(/GMT([+-])(\d{2}):(\d{2})/)
  if (!match) return 0
  const [, sign, hours, minutes] = match
  return (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes))
}

/** The instant a Las Vegas wall-clock date and time ("2026-12-03", "10:30") falls on. */
export const lasVegasTime = (date: string, time: string): Date => {
  const asUtc = new Date(`${date}T${time}:00.000Z`)
  // Correct by the offset at the guess, then again in case that crossed a DST change.
  const guess = new Date(asUtc.getTime() - offsetMinutes(asUtc) * 60_000)
  return new Date(asUtc.getTime() - offsetMinutes(guess) * 60_000)
}

/** An instant in Las Vegas time and a page's language, like "Dec 3, 2026, 10:00 AM". */
export const lasVegasDateTime = (instant: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    timeZone: lasVegasTimeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(instant))

/**
 * When an Event happens, in Las Vegas time and a page's language, like "Thursday, December 3,
 * 2026, 10:00 – 10:30 AM".
 */
export const lasVegasTimeRange = (start: string, end: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    timeZone: lasVegasTimeZone,
    dateStyle: 'full',
    timeStyle: 'short',
  }).formatRange(new Date(start), new Date(end))
