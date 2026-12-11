import { getTranslations } from 'next-intl/server'
import React from 'react'

export async function SiteFooter() {
  const t = await getTranslations('Footer')

  return (
    <footer>
      <p>{t('about')}</p>
    </footer>
  )
}
