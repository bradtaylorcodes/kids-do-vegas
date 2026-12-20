import { getTranslations, setRequestLocale } from 'next-intl/server'
import { sectionMetadata, type SectionProps } from '@/components/SectionPage'
import { BrowseControls } from '@/components/BrowseControls'
import { ListingGrid } from '@/components/ListingGrid'
import { browseLink, matches, readFilters } from '@/components/browseFilters'
import { directoryFor } from '@/components/categoryLook'
import { upcomingEvents, getResourceDirectory, getAreas } from '@/data/browse'
import { Link } from '@/i18n/navigation'

export const generateMetadata = sectionMetadata('/search')
export default async function SearchPage({ params, searchParams }: SectionProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const filters = readFilters(await searchParams)
  const [events, resources, areas, t] = await Promise.all([
    upcomingEvents(locale),
    getResourceDirectory(locale),
    getAreas(),
    getTranslations('Browse'),
  ])
  const groups = [
    {
      path: '/events',
      title: t('events'),
      listings: events.filter((event) => matches(event, filters)),
    },
    ...(['/things-to-do', '/resources'] as const).map((path) => ({
      path,
      title: t(path === '/things-to-do' ? 'thingsToDo' : 'familyResources'),
      listings: resources.filter(
        (resource) => directoryFor(resource.category?.slug) === path && matches(resource, filters),
      ),
    })),
  ] as const
  return (
    <div id="results" className="wrap-site space-y-8 py-8">
      <h1 className="text-center">{t('results')}</h1>
      <BrowseControls path="/search" areas={areas} filters={filters} />
      {groups.every((group) => !group.listings.length) && (
        <p className="py-8 text-center text-xl">{t('noResults')}</p>
      )}
      {groups.map(
        ({ path, title, listings }) =>
          listings.length > 0 && (
            <section key={path}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2>{title}</h2>
                {listings.length > 4 && (
                  <Link className="chip bg-gold" href={browseLink(path, filters)}>
                    {t('allMatches', { count: listings.length })} →
                  </Link>
                )}
              </div>
              <ListingGrid path={path} listings={listings.slice(0, 4)} filters={filters} page={1} />
            </section>
          ),
      )}
    </div>
  )
}
