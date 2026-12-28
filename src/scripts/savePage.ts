/**
 * `pnpm batch:save docs/batches/parks-trial stupak https://...`: saves a page's text as
 * `pages/stupak.txt` in the batch folder, if `batch.json` lets the agent use its site.
 *
 * For a page the Editor saved in a browser, add the file: `... https://... ~/Downloads/page.html`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { dataText, pageText } from '../batches/pageText'
import { readBatch } from '../batches/readBatch'
import { siteProblem } from '../batches/sites'

const [folder, name, url, savedFile] = process.argv.slice(2)
if (!folder || !url || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error(
    'Give the batch folder, a short name like "stupak", the page URL and, if you saved it yourself, the file.',
  )
  process.exit(1)
}

/** Fetches a page and returns its text. */
const fetchText = async (): Promise<string> => {
  // A redirect could lead to a site we haven't checked, so it isn't followed.
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; page-saver)' },
  })
  if (!response.ok) {
    const to = response.headers.get('location')
    throw new Error(`${url} answered ${response.status}${to ? `, redirecting to ${to}` : ''}.`)
  }
  const type = response.headers.get('content-type') ?? ''
  if (type.includes('json')) return dataText(await response.text())
  if (type.includes('html')) return pageText(await response.text())
  throw new Error(`${url} is ${type || 'an unknown type'}. Save it as text and give the file.`)
}

const readSaved = async (file: string): Promise<string> => {
  const text = await readFile(file, 'utf8')
  return /\.html?$/i.test(file) ? pageText(text) : text
}

try {
  const { batch } = await readBatch(folder)
  const problem = siteProblem(url, savedFile ? 'editor' : 'agent', batch)
  if (problem) throw new Error(problem)

  const text = savedFile ? await readSaved(savedFile) : await fetchText()
  const file = path.join(folder, 'pages', `${name}.txt`)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, text)
  console.log(`Saved ${file} (${text.length} characters).`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
