import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Areas } from './collections/Areas'
import { Categories } from './collections/Categories'
import { eventConstraints, Events, restrictEventLinks } from './collections/Events'
import { Locations } from './collections/Locations'
import { Organizations } from './collections/Organizations'
import { Resources, restrictResourceLinks } from './collections/Resources'
import { Users } from './collections/Users'
import { shouldPushSchema } from './db'
import { listingConstraints } from './fields/listingConstraints'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Areas, Categories, Organizations, Locations, Resources, Events],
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
    beforeSchemaInit: [restrictResourceLinks, restrictEventLinks],
    afterSchemaInit: [listingConstraints(['resources', 'events']), eventConstraints],
  }),
  sharp,
  plugins: [],
})
