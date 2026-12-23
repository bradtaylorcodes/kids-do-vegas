import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { contactEmail } from '@/contact'
import { Link } from '@/i18n/navigation'

const linkClass =
  'inline-flex min-h-11 items-center font-display text-[20px] font-semibold decoration-gold decoration-4 hover:decoration-ink'

export function SiteFooter() {
  const t = useTranslations('Footer')
  return (
    <footer className="bg-paper pt-4 pb-6 text-center text-ink sm:pt-6 sm:pb-8">
      <div className="wrap-site">
        <nav
          className="flex flex-wrap items-center justify-center gap-2.5 xs:gap-5"
          aria-label={t('label')}
        >
          <Link className={linkClass} href="/about">
            {t('aboutLink')}
          </Link>
          <Image
            src="/art/sun.svg"
            alt=""
            width={62}
            height={62}
            className="size-12 xs:size-[62px]"
          />
          <a className={linkClass} href={`mailto:${contactEmail}`}>
            {t('contact')}
          </a>
        </nav>
        <p className="mx-auto mt-2.5 max-w-[66ch] text-sm text-balance text-muted">{t('notice')}</p>
      </div>
    </footer>
  )
}
