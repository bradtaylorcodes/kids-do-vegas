# Kids Do Vegas

A directory and calendar of things to do with kids in the Las Vegas Valley, in English and Spanish. One Next.js app with Payload CMS v3 inside it ([ADR 0001](docs/adr/0001-nextjs-and-payload.md)), on Postgres. What it does and why: [docs/PRD.md](docs/PRD.md). Terms: [GLOSSARY.md](GLOSSARY.md).

## Development

Needs Node from `.nvmrc`, pnpm (pinned in `package.json`; `corepack enable` picks it up) and Docker.

```sh
cp .env.example .env    # first time only
docker compose up -d    # local Postgres on :5432
pnpm install
pnpm seed               # reset the database, load the reference and sample seeds, create the local Editor
pnpm dev                # app on http://localhost:3000, admin at /admin
```

Sign in to the admin as `editor@kidsdovegas.test` / `local-editor-password` (local only, `src/seed/localEditor.ts`).

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the app and admin locally. |
| `pnpm seed` | Drop the local database, rebuild the schema, and load the reference seed, the sample data (`src/seed/sample.ts`, `src/seed/sampleProblemReports.ts`) and the local Editor. |
| `pnpm seed:reference` | Create any missing launch Areas and Categories (`src/seed/reference.ts`). Matches by slug and never changes existing records, so it's safe to re-run. Runs on every deploy. |
| `pnpm create-editor` | Create the Editor in an empty database, e.g. production before launch. Needs `EDITOR_EMAIL` and `EDITOR_PASSWORD`. Refuses if a user exists. |
| `pnpm test` | Vitest integration tests against a real Postgres database (`kidsdovegas_test`, created automatically). Run one file with `pnpm test tests/int/users.int.spec.ts`. |
| `pnpm test:e2e` | Playwright end-to-end tests. Runs `pnpm seed` first, then uses your running `pnpm dev` or starts one. |
| `pnpm verify` | Typecheck, lint, format check, `pnpm test` and `pnpm test:e2e`. |
| `pnpm migrate:create <name>` | Create a migration after changing a collection's fields. |
| `pnpm generate:types` / `pnpm generate:importmap` | Regenerate `src/payload-types.ts` and the admin import map. |

To run the end-to-end tests as CI does, stop `pnpm dev`, then:

```sh
ENABLE_ANALYTICS=1 NEXT_PUBLIC_POSTHOG_KEY=phc_e2e_placeholder pnpm build
CI=1 pnpm test:e2e    # starts pnpm start
```

Playwright MCP (`.mcp.json`) lets agents check the running app in a browser. It uses a newer Playwright than the tests, so install its browser once with `pnpm exec playwright-mcp install-browser chromium`.

## Deploying

Production runs on Vercel with a Neon Postgres database. Merges to `main` deploy. Each pull request gets a preview deployment with its own copy of the production database ([ADR 0003](docs/adr/0003-preview-deployments-instead-of-staging.md)).

Deploys run the committed migrations in `src/migrations`, then the reference seed, then build (`pnpm build:deploy`, Vercel's build command in `vercel.json`). The Docker image runs migrations and the reference seed on start, before `next start`. Only local development and tests push schema changes automatically.

Preview databases, scheduled jobs and other operations: [docs/operations.md](docs/operations.md).

## Configuration

`.env.example` lists every variable with a local value. Set these in Vercel for the Production and Preview environments:

| Variable | Required | Default |
| --- | --- | --- |
| `DATABASE_URL` | Everywhere; set by Vercel's Neon integration | none |
| `PAYLOAD_SECRET` | Everywhere | none |
| `CRON_SECRET` | Everywhere; the job runner refuses requests without it | none |
| `SITE_URL` | Off Vercel, for absolute hreflang links | Vercel's deployment URL |
| `RESEND_API_KEY` | In production and previews, to send email | none |
| `EMAIL_FROM_ADDRESS` | No; must be on the domain verified in Resend | `noreply@kidsdovegas.com` |
| `EMAIL_FROM_NAME` | No | `Kids Do Vegas` |
| `EMAIL_CAPTURE` | No; set by the test runners, never in production | unset |
| `NEXT_PUBLIC_POSTHOG_KEY` | In production, for analytics | none: analytics off |
| `ENABLE_ANALYTICS` | For production off Vercel, and tests: `1` loads analytics anywhere | unset |

### Email

Production and previews (`NODE_ENV=production`) send through Resend (`src/email.ts`). Without `RESEND_API_KEY` the app still builds and starts, but every send logs an error and throws, so forgot-password fails visibly. Previews can send real email. The `EMAIL_FROM_ADDRESS` domain must be verified in Resend first, or Resend rejects every send.

Local development and tests never send email, even with `RESEND_API_KEY` set. They log each email and keep it in memory.

### Analytics

PostHog (US cloud) records page views and referrers on public pages, and nothing else (`src/analytics.ts`). It sets no cookies and uses no browser storage. Autocapture, session recording, surveys, feature flags and loading further scripts are off in the code, so PostHog's project settings can't turn them on. The script and events go through `/ingest` on the site's own domain (rewrites in `next.config.ts`), so ad blockers don't hide visits.

It loads only on Vercel's production deployment (`VERCEL_ENV=production`) with `NEXT_PUBLIC_POSTHOG_KEY` set, or anywhere with `ENABLE_ANALYTICS=1`. Public pages render at build time, so both must be set when the app is built; the Dockerfile takes them as build arguments. In PostHog's project settings, turn on "Discard client IP data".

### Language and indexing

English is at the root and Spanish under `/es`. The browser's language is never used. The language switch sets a one-year `language` cookie, the only cookie on public pages, and a visitor who arrives at `/` with `language=es` is sent to `/es` (`src/proxy.ts`).

Every response is sent with `X-Robots-Tag: noindex` until launch (`next.config.ts`).
