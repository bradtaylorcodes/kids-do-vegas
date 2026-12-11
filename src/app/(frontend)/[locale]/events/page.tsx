import { sectionPage } from '@/components/SectionPage'

const { generateMetadata, Page } = sectionPage({ href: '/events', namespace: 'EventsPage' })

export { generateMetadata }
export default Page
