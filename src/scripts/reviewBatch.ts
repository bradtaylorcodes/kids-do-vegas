/**
 * `pnpm batch:review docs/batches/parks-trial`: opens a page, on this computer only, where the
 * Editor checks each fact beside its quote and link. Saves to `review.json` in the batch folder.
 */
import { readFile, rename, writeFile } from 'node:fs/promises'
import { createServer, type IncomingMessage } from 'node:http'
import path from 'node:path'

import { readBatch } from '../batches/readBatch'
import { reviewData, reviewSchema, savedReviewSchema, type Review } from '../batches/review'
import { dateInLasVegas } from '../fields/lasVegasTime'

const port = Number(process.env.PORT ?? 4096)
const host = `localhost:${port}`
const folder = process.argv[2]
if (!folder) {
  console.error('Give the batch folder, like docs/batches/parks-trial.')
  process.exit(1)
}
const reviewFile = path.join(folder, 'review.json')

const readReview = async (): Promise<Review> => {
  try {
    return reviewSchema.parse(JSON.parse(await readFile(reviewFile, 'utf8')))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}
    throw error
  }
}

const load = async () =>
  reviewData(
    { ...(await readBatch(folder)), today: dateInLasVegas(new Date()) },
    await readReview(),
  )

const save = async (body: string) => {
  const { candidate, review } = savedReviewSchema.parse(JSON.parse(body))
  const all = { ...(await readReview()), [candidate]: review }
  // Written beside the file, then moved, so stopping partway never loses earlier work.
  await writeFile(`${reviewFile}.tmp`, `${JSON.stringify(all, null, 2)}\n`)
  await rename(`${reviewFile}.tmp`, reviewFile)
  return (await load()).score
}

const readBody = async (request: IncomingMessage): Promise<string> => {
  let body = ''
  for await (const chunk of request.setEncoding('utf8')) body += chunk
  return body
}

// Saves are done in turn, since each rewrites the whole file.
let lastSave: Promise<unknown> = Promise.resolve()

const server = createServer(async (request, response) => {
  const send = (status: number, type: string, body: string) =>
    response.writeHead(status, { 'Content-Type': `${type}; charset=utf-8` }).end(body)
  try {
    // Other sites open in the browser can reach this port, so refuse anything not from this page.
    const { origin } = request.headers
    if (request.headers.host !== host || (origin && origin !== `http://${host}`)) {
      return send(403, 'text/plain', 'Refused')
    }
    const route = `${request.method} ${request.url}`
    if (route === 'GET /') {
      return send(200, 'text/html', await readFile('src/batches/review.html', 'utf8'))
    }
    if (route === 'GET /data') {
      return send(200, 'application/json', JSON.stringify(await load()))
    }
    if (route === 'POST /save') {
      const body = await readBody(request)
      const saved = lastSave.then(() => save(body))
      lastSave = saved.catch(() => undefined)
      return send(200, 'application/json', JSON.stringify(await saved))
    }
    return send(404, 'text/plain', 'Not found')
  } catch (error) {
    return send(500, 'text/plain', error instanceof Error ? error.message : String(error))
  }
})

try {
  await load()
  server.on('error', (error) => {
    console.error(error.message)
    process.exit(1)
  })
  server.listen(port, 'localhost', () => {
    console.log(`Review the batch at http://${host}. Press Ctrl+C when you're done.`)
  })
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
