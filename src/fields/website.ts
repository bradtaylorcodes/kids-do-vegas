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

/** An optional website address, such as https://lvccld.org. */
export const websiteField = (): TextField => ({
  name: 'website',
  type: 'text',
  validate: (value: null | string | undefined) =>
    !value ||
    isWebsiteUrl(value) ||
    'Enter a full web address starting with https://, like "https://lvccld.org".',
})
