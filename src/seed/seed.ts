import type { Payload } from 'payload'

import { localEditor } from './localEditor'
import { seedReference } from './reference'
import { seedSample } from './sample'
import { seedSampleProblemReports } from './sampleProblemReports'

/** Fills an empty database with local development data. Later tickets add more sample data. */
export const seed = async (payload: Payload): Promise<void> => {
  await seedReference(payload)
  await seedSample(payload)
  await seedSampleProblemReports(payload)
  await payload.create({
    collection: 'users',
    data: { ...localEditor, role: 'editor' },
  })
  payload.logger.info(`Seeded local Editor ${localEditor.email}`)
}
