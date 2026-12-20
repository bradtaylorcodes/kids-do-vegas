import { notFound } from 'next/navigation'

// Keep unmatched public URLs inside the localized layout.
export default function MissingPage() {
  notFound()
}
