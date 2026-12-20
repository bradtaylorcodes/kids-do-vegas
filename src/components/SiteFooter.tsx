'use client'

import { useTranslations } from 'next-intl'
import { useRef } from 'react'

export function SiteFooter() {
  const t = useTranslations('Footer')
  const about = useRef<HTMLDialogElement>(null)
  return (
    <footer className="bg-ink py-6 text-center text-white">
      <div className="wrap-site">
        <nav
          className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-5.5 [&_:focus-visible]:outline-gold"
          aria-label={t('label')}
        >
          <button
            type="button"
            className="min-h-11 underline"
            onClick={() => about.current?.showModal()}
          >
            {t('aboutLink')}
          </button>
          <a className="inline-flex min-h-11 items-center" href="mailto:hello@kidsdovegas.com">
            {t('contact')}
          </a>
        </nav>
        <p className="mx-auto my-2.5 max-w-[66ch]">{t('notice')}</p>
        <dialog
          ref={about}
          aria-labelledby="about-title"
          className="m-auto w-[92%] max-w-md space-y-4 rounded-panel bg-paper p-6 text-ink backdrop:bg-ink/60"
        >
          <h2 id="about-title">{t('aboutLink')}</h2>
          <p>{t('about')}</p>
          <form method="dialog">
            <button className="chip">{t('close')}</button>
          </form>
        </dialog>
      </div>
    </footer>
  )
}
