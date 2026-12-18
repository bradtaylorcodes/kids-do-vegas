import type { CollectionConfig } from 'payload'

import { isEditor, userIsEditor } from '../access/isEditor'
import { siteUrl } from '../siteUrl'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: {
    forgotPassword: {
      // Payload's own link is relative, so it doesn't open from an email: it only builds an
      // absolute one when `serverURL` is set, which changes how the admin signs in (#43).
      // Same text as Payload's email, with the link on the site origin.
      generateEmailHTML: ({ req, token } = {}) => {
        const { routes, admin } = req!.payload.config
        const link = `${siteUrl().origin}${routes.admin}${admin.routes.reset}/${token}`
        return `${req!.t('authentication:youAreReceivingResetPassword')}
    <a href="${link}">${link}</a>
    ${req!.t('authentication:youDidNotRequestPassword')}`
      },
    },
  },
  access: {
    admin: ({ req }) => userIsEditor(req.user),
    // The API never creates users. The Editor comes from `pnpm create-editor` (production)
    // or `pnpm seed` (local); both skip access rules. The admin's /create-first-user page
    // also skips this rule, but Payload only allows it while no user exists.
    create: () => false,
    read: isEditor,
    update: isEditor,
    delete: isEditor,
    unlock: isEditor,
  },
  fields: [
    {
      // Only the Editor can sign in to the admin, so the role is fixed. `editor` is the
      // only value, the column is NOT NULL, and it is unique, so Postgres allows exactly
      // one account, even if the CLI and the first-user page race.
      name: 'role',
      type: 'select',
      options: [{ label: 'Editor', value: 'editor' }],
      defaultValue: 'editor',
      required: true,
      unique: true,
      saveToJWT: true,
      access: {
        update: () => false,
      },
      admin: {
        readOnly: true,
      },
    },
  ],
}
