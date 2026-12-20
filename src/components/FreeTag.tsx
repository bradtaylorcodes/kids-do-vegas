import { getTranslations } from 'next-intl/server'

export async function FreeTag() {
  const t = await getTranslations('ListingPage')
  return (
    <span className="inline-block rounded-tag bg-free px-2.75 py-1 text-sm font-heavy">
      {t('free')}
    </span>
  )
}
