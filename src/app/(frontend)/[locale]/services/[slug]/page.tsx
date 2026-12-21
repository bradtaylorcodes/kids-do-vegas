import { DetailPage, detailMetadata, type DetailProps } from '@/components/DetailPage'

// Cache each Listing on first request and revalidate on save.
export function generateStaticParams() {
  return []
}

export const generateMetadata = detailMetadata('service')

export default function Page({ params }: DetailProps) {
  return <DetailPage kind="service" params={params} />
}
