import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { isEditor } from './access/isEditor'
import { Areas } from './collections/Areas'
import { Categories } from './collections/Categories'
import { eventConstraints, Listings, restrictListingLinks } from './collections/Listings'
import { Locations } from './collections/Locations'
import { Organizations } from './collections/Organizations'
import { TranslationCache } from './collections/TranslationCache'
import { cascadeProblemReportLinks, ProblemReports } from './collections/ProblemReports'
import { Amenities } from './collections/Amenities'
import { Users } from './collections/Users'
import { shouldPushSchema } from './db'
import { emailAdapter } from './email'
import { listingConstraints } from './fields/listingConstraints'
import { hasCronSecret } from './jobs/cronSecret'
import { heartbeat } from './jobs/heartbeat'
import { translateListing } from './jobs/translateListing'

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
    Amenities,
    Listings,
    ProblemReports,
    TranslationCache,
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
    beforeSchemaInit: [restrictListingLinks, cascadeProblemReportLinks],
    afterSchemaInit: [listingConstraints(['listings']), eventConstraints],
  }),
  // Scheduled jobs. A scheduler calls GET /api/payload-jobs/run with the cron secret: Vercel
  // Cron in production (vercel.json), or by hand on previews (AGENTS.md).
  jobs: {
    tasks: [heartbeat, translateListing],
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
