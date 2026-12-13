import type { Payload } from 'payload'

import type { ProblemReport } from '../payload-types'

type SampleProblemReport = Pick<ProblemReport, 'reason' | 'message' | 'status'> & {
  /** The Resource or Event the report is about, by its English title. */
  listing: { relationTo: 'resources' | 'events'; title: string }
  email?: string
}

/**
 * Sample Problem Reports for local development and CI: every reason and status, on both
 * Resources and Events, with and without an email. Emails use the reserved example.com.
 */
export const sampleProblemReports: SampleProblemReport[] = [
  {
    listing: { relationTo: 'resources', title: 'Pavilion Center Pool Open Swim' },
    reason: 'closed',
    message: 'The pool is closed for maintenance until next month.',
    email: 'parent@example.com',
    status: 'open',
  },
  {
    listing: { relationTo: 'events', title: 'Family Lego Club' },
    reason: 'wrong-time',
    message: 'It starts at 4pm now, not 3:30.',
    status: 'open',
  },
  {
    listing: { relationTo: 'resources', title: 'Discovery Children’s Museum' },
    reason: 'wrong-price',
    message: 'Admission went up to $20 for kids.',
    email: 'museum.fan@example.com',
    status: 'resolved',
  },
  {
    listing: { relationTo: 'events', title: 'Puppet Show' },
    reason: 'other',
    message: 'great show!!',
    status: 'dismissed',
  },
]

/** Loads the sample Problem Reports. Needs the sample Resources and Events. */
export const seedSampleProblemReports = async (payload: Payload): Promise<void> => {
  for (const { listing, ...report } of sampleProblemReports) {
    const { docs } = await payload.find({
      collection: listing.relationTo,
      where: { title: { equals: listing.title } },
      locale: 'en',
      depth: 0,
      limit: 1,
    })
    const [doc] = docs
    if (!doc) throw new Error(`Sample Problem Report needs the Listing ${listing.title}`)
    await payload.create({
      collection: 'problem-reports',
      data: { ...report, [listing.relationTo === 'resources' ? 'resource' : 'event']: doc.id },
    })
  }
  payload.logger.info(`Seeded ${sampleProblemReports.length} sample Problem Reports`)
}
