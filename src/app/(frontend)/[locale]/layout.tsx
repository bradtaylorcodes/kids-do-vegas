import localFont from 'next/font/local'
import type { Metadata } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import React from 'react'

import { analyticsKey } from '@/analytics'
import { Analytics } from '@/components/Analytics'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { routing } from '@/i18n/routing'
import { siteUrl } from '@/siteUrl'

import '../public.css'

const fredoka = localFont({
  src: '../fonts/fredoka.woff2',
  weight: '300 700',
  variable: '--fredoka',
})
const nunito = localFont({ src: '../fonts/nunito.woff2', weight: '200 1000', variable: '--nunito' })

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'Site' })

  return {
    metadataBase: siteUrl(),
    title: { default: t('name'), template: `%s · ${t('name')}` },
    description: t('description'),
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const posthogKey = analyticsKey()

  return (
    <html lang={locale} className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </NextIntlClientProvider>
        {posthogKey && <Analytics apiKey={posthogKey} />}
      </body>
    </html>
  )
}
