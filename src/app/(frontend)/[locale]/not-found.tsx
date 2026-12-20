import { getTranslations } from 'next-intl/server'

import { HeaderBand } from '@/components/HeaderBand'
import { Link } from '@/i18n/navigation'

export default async function NotFound() {
  const t = await getTranslations('NotFound')
  const nav = await getTranslations('Navigation')
  return (
    <>
      <title>{t('title')}</title>
      <HeaderBand section="not-found">
        <h1>{t('title')}</h1>
        <p>{t('description')}</p>
      </HeaderBand>
      <div className="wrap-site flex flex-wrap justify-center gap-3 py-7">
        <Link className="chip bg-ink text-paper" href="/">
          {t('home')}
        </Link>
        <Link className="chip" href="/things-to-do">
          {nav('things-to-do')}
        </Link>
        <Link className="chip" href="/resources">
          {nav('resources')}
        </Link>
        <Link className="chip" href="/events">
          {nav('events')}
        </Link>
        <Link className="chip" href="/areas">
          {nav('areas')}
        </Link>
      </div>
    </>
  )
}
