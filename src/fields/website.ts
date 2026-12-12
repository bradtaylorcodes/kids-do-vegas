import type { TextField } from 'payload'

/** Accepts only full http or https addresses, so a website link always opens. */
export const isWebsiteUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

/** An optional web address, such as https://lvccld.org. Named `website` unless given. */
export const websiteField = ({
  name = 'website',
  label,
  description,
}: { name?: string; label?: string; description?: string } = {}): TextField => ({
  name,
  ...(label ? { label } : {}),
  type: 'text',
  ...(description ? { admin: { description } } : {}),
  validate: (value: null | string | undefined) =>
    !value ||
    isWebsiteUrl(value) ||
    'Enter a full web address starting with https://, like "https://lvccld.org".',
})
