import { useTranslations } from 'next-intl'

import { contactEmail } from '@/contact'
import { Link } from '@/i18n/navigation'

export function SiteFooter() {
  const t = useTranslations('Footer')
  return (
    <footer className="bg-ink py-6 text-center text-white">
      <div className="wrap-site">
        <nav
          className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-5.5 [&_:focus-visible]:outline-gold"
          aria-label={t('label')}
        >
          <Link className="inline-flex min-h-11 items-center" href="/about">
            {t('aboutLink')}
          </Link>
          <a className="inline-flex min-h-11 items-center" href={`mailto:${contactEmail}`}>
            {t('contact')}
          </a>
        </nav>
        <p className="mx-auto my-2.5 max-w-[66ch]">{t('notice')}</p>
      </div>
    </footer>
  )
}
