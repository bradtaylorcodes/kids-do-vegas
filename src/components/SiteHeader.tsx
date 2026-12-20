'use client'

import { Suspense } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'

import { LanguageSwitch } from './LanguageSwitch'

export function SiteHeader() {
  const t = useTranslations('Navigation')
  const pathname = usePathname()
  return (
    <header className="wrap-site flex min-h-20.5 flex-wrap items-center justify-between gap-1.5 pt-2.5 md:pt-0 lg:gap-3">
      <Link href="/" aria-label={t('home')} className="py-1.5">
        <Image
          src="/art/kids-do-vegas.webp"
          width={180}
          height={90}
          alt=""
          loading="eager"
          unoptimized
          className="h-auto w-[clamp(132px,36vw,180px)]"
        />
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
