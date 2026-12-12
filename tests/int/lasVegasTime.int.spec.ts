import { describe, expect, it } from 'vitest'

import { dateInLasVegas, lasVegasTime } from '../../src/fields/lasVegasTime'

describe('Las Vegas time', () => {
  it.each([
    ['2026-12-03', '10:00', '2026-12-03T18:00:00.000Z'],
    ['2026-07-04', '10:00', '2026-07-04T17:00:00.000Z'],
    // The days daylight saving time starts and ends.
    ['2026-03-08', '10:00', '2026-03-08T17:00:00.000Z'],
    ['2026-11-01', '10:00', '2026-11-01T18:00:00.000Z'],
    ['2026-12-31', '21:30', '2027-01-01T05:30:00.000Z'],
  ])('reads %s at %s as %s', (date, time, instant) => {
    expect(lasVegasTime(date, time).toISOString()).toBe(instant)
  })

  it.each([
    ['2026-12-03T18:00:00.000Z', '2026-12-03'],
    ['2026-12-04T05:00:00.000Z', '2026-12-03'],
    ['2026-12-04T08:00:00.000Z', '2026-12-04'],
  ])('dates %s as %s', (instant, date) => {
    expect(dateInLasVegas(instant)).toBe(date)
  })
})
