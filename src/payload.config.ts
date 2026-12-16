import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { isEditor } from './access/isEditor'
import { Areas } from './collections/Areas'
import { Categories } from './collections/Categories'
import { Events } from './collections/Events'
import { eventConstraints, restrictEventLinks } from './collections/Events/schema'
import { Locations } from './collections/Locations'
import { Organizations } from './collections/Organizations'
import { ProblemReports } from './collections/ProblemReports'
import {
  cascadeProblemReportLinks,
  problemReportConstraints,
} from './collections/ProblemReports/schema'
import { Resources } from './collections/Resources'
import { restrictResourceLinks } from './collections/Resources/schema'
import { Users } from './collections/Users'
import { listingConstraints } from './db/listingConstraints'
import { shouldPushSchema } from './db/push'
import { emailAdapter } from './email'
import { hasCronSecret } from './jobs/cronSecret'
import { heartbeat } from './jobs/heartbeat'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Areas,
    Categories,
    Organizations,
    Locations,
    Resources,
    Events,
    ProblemReports,
  ],
  // Spanish is the only second language (PRD §6.2). Untranslated text falls back to English.
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'es', label: 'Español' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  editor: lexicalEditor(),
  email: emailAdapter(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    push: shouldPushSchema(),
    migrationDir: path.resolve(dirname, 'migrations'),
    beforeSchemaInit: [restrictResourceLinks, restrictEventLinks, cascadeProblemReportLinks],
    afterSchemaInit: [
      listingConstraints(['resources', 'events']),
      eventConstraints,
      problemReportConstraints,
    ],
  }),
  // Scheduled jobs. A scheduler calls GET /api/payload-jobs/run with the cron secret: Vercel
  // Cron in production (vercel.json), or by hand on previews (AGENTS.md).
  jobs: {
    tasks: [heartbeat],
    access: {
      // Only the scheduler, never a signed-in user: the endpoint is a GET, so a link could
      // otherwise make the Editor's browser run jobs.
      run: ({ req }) => hasCronSecret(req),
    },
    // Keep completed jobs: they are the record of each run that the Editor sees.
    deleteJobOnComplete: false,
    jobsCollectionOverrides: ({ defaultJobsCollection }) => ({
      ...defaultJobsCollection,
      labels: { singular: 'Job Run', plural: 'Job Runs' },
      access: { ...defaultJobsCollection.access, read: isEditor },
      admin: {
        ...defaultJobsCollection.admin,
        hidden: false,
        useAsTitle: 'taskSlug',
        defaultColumns: ['taskSlug', 'createdAt', 'completedAt', 'hasError'],
      },
    }),
  },
  sharp,
  plugins: [],
})
