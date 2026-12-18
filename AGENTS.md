# Kids Do Vegas

One Next.js app with Payload CMS v3 inside it ([ADR 0001](docs/adr/0001-nextjs-and-payload.md)), on Postgres.

## Development

Needs Node from `.nvmrc` and pnpm (pinned in `package.json`; `corepack enable` picks it up) and Docker.

```sh
cp .env.example .env    # first time only
docker compose up -d    # local Postgres on :5432
pnpm install
pnpm seed               # reset the database, load the reference and sample seeds, create the local Editor
pnpm dev                # app on http://localhost:3000, admin at /admin
```

**Local Editor login** (created by `pnpm seed`, local only): `editor@kidsdovegas.test` / `local-editor-password`. Defined in `src/seed/localEditor.ts`.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the app and admin locally. |
| `pnpm create-editor` | Create the Editor in an empty database, e.g. production before launch. Needs `EDITOR_EMAIL` and `EDITOR_PASSWORD`. Never wipes anything; refuses if a user exists. |
| `pnpm seed` | Drop the local database, rebuild the schema, and load the seed (the reference seed, sample Organizations, Locations, Resources and Events from `src/seed/sample.ts`, sample Problem Reports from `src/seed/sampleProblemReports.ts`, and the local Editor). |
| `pnpm seed:reference` | Create any missing launch Areas and Categories (`src/seed/reference.ts`). Matches by slug and never changes existing records, so it's safe to re-run. Runs on every deploy. |
| `pnpm test` | Vitest integration tests against Payload's Local API and a real Postgres database (`kidsdovegas_test`, created automatically). Never mock the database. Run one file with `pnpm test tests/int/users.int.spec.ts`. |
| `pnpm test:e2e` | Playwright end-to-end tests. Runs `pnpm seed` first, then uses your running `pnpm dev` or starts one. The revalidation tests need a production build and fail against `pnpm dev`. To run everything as CI does, stop it, run `ENABLE_ANALYTICS=1 NEXT_PUBLIC_POSTHOG_KEY=phc_e2e_placeholder pnpm build`, then `CI=1 pnpm test:e2e`, which starts `pnpm start`. |
| `pnpm verify` | Typecheck, lint, format check, `pnpm test`, and `pnpm test:e2e`. Run before calling work done. |
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | Individually. Generated files (migrations, `payload-types.ts`) are excluded in `.prettierignore`. |
| `pnpm generate:types` / `pnpm generate:importmap` | Regenerate `src/payload-types.ts` and the admin import map after changing collections or admin components. |

### Schema changes and migrations

In local development and tests, Payload pushes schema changes to the database automatically. Previews and production never push: they run the committed migrations in `src/migrations` on deploy ([ADR 0003](docs/adr/0003-preview-deployments-instead-of-staging.md)). After changing a collection's fields, run `pnpm migrate:create <name>` and commit the generated files. CI fails if the config has schema changes without a migration.

Deploys run migrations and then the reference seed before building (`pnpm build:deploy`, set as Vercel's build command in `vercel.json`). The Docker image runs both on start, before `next start`.

### Preview databases

Each preview deployment gets its own Neon database branch, `preview/<git branch>`, copied from production by Vercel's Neon integration (ADR 0003). The integration only deletes it once Vercel deletes the git branch's last deployment, which can take months, so `.github/workflows/neon-preview-cleanup.yml` deletes it when the pull request is merged or closed. It needs the repository variable `NEON_PROJECT_ID` (Neon project settings) and secret `NEON_API_KEY` (Neon → Account Settings → API Keys), and fails if either is missing. A branch that doesn't exist is skipped.

### Retiring a launch Area or Category

The reference seed recreates any launch Area or Category whose slug is missing, so deleting one in the admin only lasts until the next deploy. To retire one for good:

1. Remove its entry from `referenceAreas` or `referenceCategories` in `src/seed/reference.ts`, and deploy that change.
2. Then delete the record in the production admin. Previews copy production's database, and `pnpm seed` rebuilds local and CI databases from the seed list, so neither brings it back.

Do step 1 first: a deploy between the two steps would recreate the record.

This is manual for now and should be automated later, for example by having the seed skip records the Editor has deleted.

### Scheduled jobs

Jobs run through Payload's job runner, `GET /api/payload-jobs/run`. It only runs for a request with `Authorization: Bearer $CRON_SECRET` and refuses everything else with 401, including the signed-in Editor. Set `CRON_SECRET` in every environment (`.env.example` has a local value). Jobs are defined under `src/jobs` and registered in `src/payload.config.ts`.

In production, Vercel Cron calls the runner every hour (`crons` in `vercel.json`) and sends the secret itself. Any other scheduler can do the same by calling the endpoint with the header (ADR 0001). Each call queues and runs the no-op `heartbeat` job. Completed jobs are kept, and the Editor sees them in the admin under **Job Runs**.

Vercel Cron only runs on production, so trigger the runner by hand on a preview. Previews are behind deployment protection, so also send a protection bypass token (Vercel project settings → Deployment Protection → Protection Bypass for Automation):

```sh
curl -H "Authorization: Bearer $CRON_SECRET" \
  -H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET" \
  https://<preview-url>/api/payload-jobs/run
```

Locally, the same call works against `http://localhost:$PORT` with the `CRON_SECRET` from `.env`.

### Public pages and site text

Public pages live under `src/app/(frontend)/[locale]`: English at the root, Spanish under `/es`. Routing, including the translated Spanish path segments (`/es/recursos`, `/es/eventos`), is in `src/i18n/routing.ts`. The browser's language is never used. The language switch sets a one-year `language` cookie, the only cookie on public pages, and a visitor who arrives at `/` with `language=es` is sent to `/es` (`src/proxy.ts`). No other URL redirects. A new public section needs an entry in its `pathnames` and its own `hreflang` links (`localeAlternates` in `src/i18n/metadata.ts`).

Site text (navigation, footer, notes) is in `messages/en.json` and `messages/es.json`, translated by hand. Add every key to both: a test fails if Spanish is missing one. Listing content is translated in Payload, not here.

Public pages read Payload only through `src/data/`, one function per thing a page shows, each wrapped in `cachedRead` ([ADR 0004](docs/adr/0004-public-reads-and-tagged-caching.md)). It caches the result tagged with every collection in it, relationships included, and a hook on each public collection clears its tag on every save. A page that calls Payload itself is never refreshed. Listing pages render on their first request and stay cached until a save clears one of their tags, or for an hour at most for Events. `pnpm dev` renders every request instead.

Every response is sent with `X-Robots-Tag: noindex` until launch (`next.config.ts`). hreflang links are absolute: set `SITE_URL` outside Vercel, which otherwise uses its own deployment URL.

### Email

Payload's email adapter is chosen in `src/email.ts`:

- **Production and previews** (`NODE_ENV=production`) send through Resend when `RESEND_API_KEY` is set. Without it, the app still builds and starts, but every attempt to send logs an error and throws, so forgot-password fails visibly instead of pretending to succeed.
- **Local development and tests** never send email, even with `RESEND_API_KEY` set. `pnpm test` and `pnpm test:e2e` set `EMAIL_CAPTURE=1`, which forces capture even in a production build (CI runs the end-to-end tests against one). Each email is logged and kept in memory; tests read them with `capturedEmails()` and reset with `clearCapturedEmails()`.

| Variable | Required | Default |
| --- | --- | --- |
| `RESEND_API_KEY` | In production and previews, to send email | none |
| `EMAIL_FROM_ADDRESS` | No; must be on the domain verified in Resend | `noreply@kidsdovegas.com` |
| `EMAIL_FROM_NAME` | No | `Kids Do Vegas` |
| `EMAIL_CAPTURE` | No; set by the test runners, never in production | unset |

Set them in Vercel for the Production and Preview environments. Previews can send real email (ADR 0003). The `EMAIL_FROM_ADDRESS` domain (`kidsdovegas.com` by default) must be verified in Resend first, or Resend rejects every send.

### Analytics

PostHog (US cloud) records page views and referrers on public pages, and nothing else (`src/analytics.ts`). It keeps its state in page memory, so it sets no cookies and uses no browser storage. Autocapture, session recording, surveys, feature flags and loading further scripts are all off in the code, so PostHog's project settings can't turn them on. The script and events go through `/ingest` on the site's own domain (rewrites in `next.config.ts`; `src/proxy.ts` skips `/ingest`), so ad blockers don't hide visits.

It loads only on Vercel's production deployment (`VERCEL_ENV=production`), never on previews or locally, and only when `NEXT_PUBLIC_POSTHOG_KEY` is set. `ENABLE_ANALYTICS=1` loads it anywhere: set it for production on a host other than Vercel (the Dockerfile takes both as build arguments and keeps them in the running image). The end-to-end tests set it with a placeholder key, so every test loads PostHog's real script through `/ingest`. The analytics tests answer PostHog's event requests themselves (`tests/e2e/analytics.e2e.spec.ts`); PostHog drops the other tests' events, which come from an automated browser with a key that isn't a real project. Public pages render at build time, so both variables must be set when the app is built. In PostHog's project settings, turn on "Discard client IP data".

| Variable | Required | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_POSTHOG_KEY` | In production, for analytics | none: analytics off |
| `ENABLE_ANALYTICS` | For production off Vercel, and tests: `1` loads analytics anywhere | unset |

`pnpm test:e2e` reuses a running `pnpm dev`, which doesn't load analytics, so the analytics tests fail against it with a message saying so. Stop it, or start it with `ENABLE_ANALYTICS=1 NEXT_PUBLIC_POSTHOG_KEY=phc_e2e_placeholder pnpm dev`.

### End-to-end testing tools

Playwright MCP is configured in `.mcp.json` for checking the running app in a browser. It's pinned in `devDependencies` and runs headless Chromium with an in-memory profile, so no sign-in carries over between sessions. It uses a newer Playwright than the tests, so install its browser once with `pnpm exec playwright-mcp install-browser chromium`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (`bradtaylorcodes/kids-do-vegas`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
