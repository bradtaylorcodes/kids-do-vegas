import { monthsAt } from '@/fields/ages'
import { getTranslations } from 'next-intl/server'
import type { Listing } from '@/payload-types'

export async function RecommendedAges({ range: { min, max } }: { range: Listing['ageRange'] }) {
  const t = await getTranslations('ListingPage')
  if (min === 0 && max === monthsAt(18, 'max')) return (await getTranslations('Browse'))('allAges')
  // An inclusive whole-year upper bound ends the month before the next birthday.
  if (min >= 24 && min % 12 === 0 && max % 12 === 11 && max - min > 11)
    return (await getTranslations('Browse'))('ageRange', {
      min: min / 12,
      max: Math.floor(max / 12),
    })
  const age = (months: number, end: boolean) => {
    if (months === 0) return t('birth')
    if (months < 24) return t('months', { count: months })
    const years = t('years', { count: Math.floor(months / 12) })
    const rest = months % 12
    return !rest || (end && rest === 11 && min <= months - rest)
      ? years
      : years + ' ' + t('months', { count: rest })
  }
  const from = age(min, false)
  const to = age(max, true)
  return from === to ? from : t('ages', { from, to })
}
