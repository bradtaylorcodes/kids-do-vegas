import { getTranslations, setRequestLocale } from 'next-intl/server'

import { HeaderBand } from '@/components/HeaderBand'
import { sectionMetadata, type SectionProps } from '@/components/sectionMetadata'
import { contactEmail } from '@/contact'

export const generateMetadata = sectionMetadata('/about')

export default async function AboutPage({ params }: SectionProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('AboutPage')

  return (
    <>
      <HeaderBand section="/about">
        <h1>{t('heading')}</h1>
        <p className="max-w-[60ch]">{t('intro')}</p>
      </HeaderBand>
      <div className="mx-auto max-w-[68ch] space-y-9 px-5 pt-7 pb-16">
        <section className="space-y-3">
          <h2>{t('sourcesTitle')}</h2>
          <p>{t('sources')}</p>
        </section>
        <section className="space-y-3">
          <h2>{t('translationTitle')}</h2>
          <p>{t('translation')}</p>
        </section>
        <section className="space-y-3">
          <h2>{t('contactTitle')}</h2>
          <p>
            {t.rich('contact', {
              address: contactEmail,
              email: (address) => <a href={`mailto:${contactEmail}`}>{address}</a>,
            })}
          </p>
        </section>
      </div>
    </>
  )
}
