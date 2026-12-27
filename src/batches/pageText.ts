import { JSDOM } from 'jsdom'

/**
 * A page's text, one piece per line. Includes image titles and descriptions, because the
 * county's park pages show features only as icons. Scripts never run.
 */
export const pageText = (html: string): string => {
  const { document, NodeFilter } = new JSDOM(html).window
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
