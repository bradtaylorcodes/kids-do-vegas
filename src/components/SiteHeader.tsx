'use client'

import { Suspense } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'

import { LanguageSwitch } from './LanguageSwitch'

export function SiteHeader() {
  const t = useTranslations('Navigation')
  const site = useTranslations('Site')
  const pathname = usePathname()
  return (
    <header className="wrap-site flex min-h-20.5 flex-wrap items-center justify-between gap-1.5 pt-2.5 md:pt-0 lg:gap-3">
      <Link
        href="/"
        aria-label={t('home')}
        className="flex min-h-11 items-center gap-1 font-display text-[18px] leading-[1.04] font-semibold tracking-logo no-underline xs:text-[22px] sm:gap-2 sm:text-[25px] lg:text-[30px]"
      >
        <Image
          src="/art/sun.svg"
          width={54}
          height={54}
          alt=""
          className="w-7 -rotate-10 xs:w-8.5 sm:w-11.75"
        />
        {site('name')}
      </Link>
      <nav
        className="order-3 flex w-full flex-wrap items-center justify-evenly gap-1.5 text-label xs:gap-3.75 sm:text-body md:order-none md:w-auto md:justify-normal lg:gap-8"
        aria-label={t('label')}
      >
        {(['resources', 'events', 'areas'] as const).map((section) => {
          const href = `/${section}` as const
          return (
            <Link
              key={section}
              href={href}
              aria-current={
                pathname === href
                  ? 'page'
                  : pathname.startsWith(href + '/')
                    ? 'location'
                    : undefined
              }
              className="inline-flex min-h-11 items-center no-underline decoration-brown decoration-4 underline-offset-7 hover:underline aria-[current]:underline"
            >
              {t(section)}
            </Link>
          )
        })}
      </nav>
      <Suspense>
        <LanguageSwitch />
      </Suspense>
    </header>
  )
}
