import { setRequestLocale } from 'next-intl/server'
import { sectionMetadata, type SectionProps } from '@/components/sectionMetadata'
import { UpcomingEvents } from '@/components/UpcomingEvents'
import { getAreas } from '@/data/browse'

export const generateMetadata = sectionMetadata('/events')
export default async function EventsPage({ params, searchParams }: SectionProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const query = await searchParams
  return <UpcomingEvents full query={query} areas={await getAreas()} />
}
