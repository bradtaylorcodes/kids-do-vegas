import { getTranslations, setRequestLocale } from 'next-intl/server'
import { connection } from 'next/server'
import { sectionMetadata, type SectionProps } from '@/components/sectionMetadata'
import { AreaLinks } from '@/components/BrowseSections'
import { HeaderBand } from '@/components/HeaderBand'
import { getAreas } from '@/data/browse'

export const generateMetadata = sectionMetadata('/areas')
export default async function AreasPage({ params }: SectionProps) {
  const { locale } = await params
  setRequestLocale(locale)
  await connection()
  const t = await getTranslations('AreasPage')
  return (
    <>
      <HeaderBand section="/areas">
        <h1>{t('title')}</h1>
        <p>{t('description')}</p>
      </HeaderBand>
      <AreaLinks areas={await getAreas()} />
    </>
  )
}
