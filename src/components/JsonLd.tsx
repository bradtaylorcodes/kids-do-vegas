import type { StructuredData } from '@/structuredData'

/** schema.org data for search engines. Visitors see nothing. */
export function JsonLd({ data }: { data: StructuredData[] }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': data })
  return (
    <script
      type="application/ld+json"
      // Listing text could contain `</script>`, so no `<` reaches the page.
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, '\\u003c') }}
    />
  )
}
