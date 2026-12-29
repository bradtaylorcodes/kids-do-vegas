import { JSDOM } from 'jsdom'

/** Data as text, one "NAME: value" per line, leaving out anything empty. */
export const dataText = (json: string): string => {
  const lines: string[] = []
  const walk = (name: string, value: unknown) => {
    if (value === null || value === '') return
    if (typeof value === 'object') Object.entries(value).forEach(([key, item]) => walk(key, item))
    else lines.push(`${name}: ${String(value)}`)
  }
  walk('value', JSON.parse(json))
  return `${lines.join('\n')}\n`
}

/**
 * A page's text, one piece per line. Includes image titles and descriptions, because the
 * county's park pages show features only as icons. Scripts never run and styles are never read.
 */
export const pageText = (html: string): string => {
  const { DOMParser, NodeFilter } = new JSDOM().window
  // Not `new JSDOM(html)`, which reads the page's styles and throws on some broken ones.
  const document = new DOMParser().parseFromString(html, 'text/html')
  document.querySelectorAll('script, style, noscript, template').forEach((node) => node.remove())
  const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  const lines: string[] = []
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (node.nodeName === 'IMG') {
      const image = node as HTMLImageElement
      lines.push(...new Set([image.alt, image.title]))
    } else if (node.nodeType === 3) lines.push(node.textContent ?? '')
  }
  return `${lines
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')}\n`
}
