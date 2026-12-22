'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'

import { LanguageSwitch } from './LanguageSwitch'

export function SiteHeader() {
  const t = useTranslations('Navigation')
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const navigation = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return

    function dismissOutside(event: Event) {
      if (
        event.target instanceof Node &&
        !navigation.current?.contains(event.target) &&
        !toggle.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    const desktop = window.matchMedia('(min-width: 821px)')
    const close = () => setOpen(false)
    desktop.addEventListener('change', close)
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('focusin', dismissOutside)
    return () => {
      desktop.removeEventListener('change', close)
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('focusin', dismissOutside)
    }
  }, [open])

  return (
    <header className="wrap-site relative z-20 grid grid-cols-[1fr_auto_auto] items-center gap-2 pt-2 pb-3 md:grid-cols-[1fr_auto_1fr] md:pt-3 md:pb-4">
      <Link href="/" aria-label={t('home')} className="justify-self-start">
        <Image
          src="/art/kids-do-vegas.svg"
          width={180}
          height={90}
          alt=""
          loading="eager"
          unoptimized
          className="h-auto w-[clamp(104px,33vw,128px)] md:w-[clamp(128px,14vw,156px)]"
        />
      </Link>
      <button
        type="button"
        ref={toggle}
        aria-label={t('menu')}
        aria-expanded={open}
        aria-controls="main-navigation"
        onClick={() => setOpen(!open)}
        className="order-last grid size-11 cursor-pointer place-items-center rounded-pill bg-gold md:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6 stroke-current"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d={open ? 'M5 5l14 14M5 19 19 5' : 'M4 6h16M4 12h16M4 18h16'} />
        </svg>
      </button>
      {open && (
        <div
          aria-hidden="true"
          className="absolute top-full left-1/2 h-dvh w-screen -translate-x-1/2 bg-ink/25 md:hidden"
        />
      )}
      <nav
        ref={navigation}
        id="main-navigation"
        className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-[calc(100%+6px)] flex-col gap-1 rounded-tag border-2 border-ink bg-white p-2.5 shadow-press md:static md:flex md:flex-row md:rounded-pill md:p-1.25`}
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
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center justify-between rounded-field px-3.5 text-body font-heavy no-underline hover:bg-ink/10 aria-[current]:bg-gold md:min-h-11 md:rounded-pill md:px-2 md:text-base lg:px-4 lg:text-body"
            >
              {t(section)}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4 fill-none stroke-current md:hidden"
                strokeWidth="2"
              >
                <path d="m9 5 7 7-7 7" />
              </svg>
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
