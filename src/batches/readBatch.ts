import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'

import { readCandidates } from './candidates'
import type { BatchInput } from './check'
import { batchSchema, listingSchema, supportSchema } from './format'
import { reviewSchema, type Review } from './review'

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT'

const readJson = async <T>(file: string, schema: z.ZodType<T>): Promise<T> => {
  let data: unknown
  try {
    data = JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error(`${file} isn't valid JSON: ${error.message}`)
    throw error
  }
  const result = schema.safeParse(data)
  if (!result.success) throw new Error(`${file}:\n${z.prettifyError(result.error)}`)
  return result.data
}

/** The folder's files with an extension, or none if the batch hasn't got that far. */
const filesIn = async (folder: string, extension: string): Promise<string[]> => {
  try {
    return (await readdir(folder)).filter((name) => name.endsWith(extension)).sort()
  } catch (error) {
    if (isMissing(error)) return []
    throw error
  }
}

export const reviewFile = (folder: string): string => path.join(folder, 'review.json')

/** The Editor's marks so far, which are only on the computer they reviewed on. */
export const readReview = async (folder: string): Promise<Review> =>
  readJson(reviewFile(folder), reviewSchema).catch((error) => {
    if (isMissing(error)) return {}
    throw error
  })

/** Reads a batch folder. Throws, naming the file, if one doesn't follow the format. */
export const readBatch = async (folder: string): Promise<Omit<BatchInput, 'today'>> => {
  const inFolder = (...parts: string[]) => path.join(folder, ...parts)
  const pages = new Map<string, string>()
  for (const name of await filesIn(inFolder('pages'), '.txt')) {
    pages.set(name, await readFile(inFolder('pages', name), 'utf8'))
  }
  const listings = []
  for (const name of await filesIn(inFolder('listings'), '.json')) {
    listings.push(await readJson(inFolder('listings', name), listingSchema))
  }
  const verdicts = await readJson(inFolder('support.json'), supportSchema).catch((error) => {
    if (isMissing(error)) return []
    throw error
  })
  return {
    batch: await readJson(inFolder('batch.json'), batchSchema),
    candidates: readCandidates(await readFile(inFolder('candidates.csv'), 'utf8')),
    listings,
    pages,
    verdicts,
  }
}
