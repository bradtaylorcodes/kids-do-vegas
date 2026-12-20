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
    <header className="wrap-site grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 pt-2 pb-1.5 min-[740px]:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] min-[740px]:py-3">
      <Link href="/" aria-label={t('home')} className="justify-self-start">
        <Image
          src="/art/kids-do-vegas.svg"
          width={180}
          height={90}
          alt=""
          loading="eager"
          unoptimized
          className="h-auto w-[clamp(120px,18vw,156px)]"
        />
      </Link>
      <nav
        className="order-3 col-span-full flex items-center justify-between gap-2.5 text-center text-sm leading-tight [overflow-wrap:normal] xs:text-label min-[460px]:text-base min-[740px]:order-none min-[740px]:col-span-1 min-[740px]:gap-[clamp(20px,calc(5vw-20px),44px)] lg:text-body"
        aria-label={t('label')}
      >
        {(['things-to-do', 'events', 'resources', 'areas'] as const).map((section) => {
          const href = `/${section}` as const
          return (
            <Link
              key={section}
              href={href}
              aria-current={
                pathname === href
                  ? 'page'
                  : section === 'events' && pathname.startsWith(href + '/')
                    ? 'location'
                    : undefined
              }
              className="relative inline-flex min-h-11 items-center justify-center text-balance no-underline after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:rounded-pill hover:after:bg-brown aria-[current]:after:bg-brown"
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
