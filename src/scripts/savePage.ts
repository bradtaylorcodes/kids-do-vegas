/**
 * `pnpm batch:save docs/batches/parks-trial stupak https://...`: saves a page's text as
 * `pages/stupak.txt` in the batch folder, if `batch.json` lets the agent use its site.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { pageText } from '../batches/pageText'
import { readBatch } from '../batches/readBatch'
import { siteProblem } from '../batches/sites'

const [folder, name, url] = process.argv.slice(2)
if (!folder || !url || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error('Give the batch folder, a short name like "stupak", and the page URL.')
  process.exit(1)
}

try {
  const { batch } = await readBatch(folder)
  const problem = siteProblem(url, 'agent', batch)
  if (problem) throw new Error(problem)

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
  const text = pageText(await response.text())
  const file = path.join(folder, 'pages', `${name}.txt`)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, text)
  console.log(`Saved ${file} (${text.length} characters).`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
