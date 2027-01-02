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
| `pnpm seed:reference` | Create any missing launch Areas, Categories and Amenities (`src/seed/reference.ts`). Matches by slug and is safe to re-run: it only fills in missing Spanish names and allows a newly created Amenity in its Category, and never undoes the Editor's changes. Runs on every deploy. |
| `pnpm batch:import <folder>` | Show what importing a [research batch](docs/batches/README.md) would do. Add `--write` to create the drafts. Needs `--host` for any database not on this computer. |
| `pnpm create-editor` | Create the Editor in an empty database, e.g. production before launch. Needs `EDITOR_EMAIL` and `EDITOR_PASSWORD`. Refuses if a user exists. |
| `pnpm test` | Vitest integration tests against a real Postgres database (`kidsdovegas_test`, created automatically). |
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
| `SITE_URL` | Off Vercel, for absolute URLs in hreflang links, structured data, `sitemap.xml` and `robots.txt` | Vercel's deployment URL |
| `RESEND_API_KEY` | In production and previews, to send email | none |
| `EMAIL_FROM_ADDRESS` | No; must be on the domain verified in Resend | `noreply@kidsdovegas.com` |
| `EMAIL_FROM_NAME` | No | `Kids Do Vegas` |
| `EMAIL_CAPTURE` | No; set by the test runners, never in production | unset |
| `NEXT_PUBLIC_POSTHOG_KEY` | In production, for analytics | none: analytics off |
| `ENABLE_ANALYTICS` | For production off Vercel, and tests: `1` loads analytics anywhere | unset |
| `ANTHROPIC_API_KEY` | In production and previews, to translate Listings | none |
| `TRANSLATION_MODEL` | No | `claude-haiku-5-5` |
| `FAKE_TRANSLATOR` | No; set by the test runners, never in production | unset |

### Email

Production and previews (`NODE_ENV=production`) send through Resend (`src/email.ts`). Without `RESEND_API_KEY` the app still builds and starts, but every send logs an error and throws, so forgot-password fails visibly. Previews can send real email. The `EMAIL_FROM_ADDRESS` domain must be verified in Resend first, or Resend rejects every send.

Local development and tests never send email, even with `RESEND_API_KEY` set. They log each email and keep it in memory.

### Automatic translation

Every published Listing is translated into Spanish automatically, with no review step (ES-2). Publishing a Listing, changing the English text of a published one, or saving a published one that is still Not translated queues a `translateListing` job in the same save. It runs right after the response, through Next's `after()` (`src/jobs/translateListing.ts`). Drafts and Edited Listings are never translated.

The job sends the English title, description and Price Note, plus daily hours for Places or the schedule for Services, to the Anthropic API with `TRANSLATION_MODEL` (`src/translation/`), and writes the Spanish, so Translation Status becomes Automatic. Before writing, it reads the Listing again and skips it if it became Edited or unpublished, has a newer draft, or its English changed meanwhile. Identical English text with the same model and instructions comes from the internal translation cache without calling the API.

A failure leaves the Listing as it was and shows in **Job Runs**: a first translation stays Not translated, and a re-translation keeps its earlier Spanish, still Automatic. The job is retried up to 3 times on the next runner call (the hourly cron in production).

Without `ANTHROPIC_API_KEY`, production and previews fail every translation job visibly, and local development queues none. With a key in `.env`, local development calls the real API. Previews copy production's database, so with a key every publish there calls the real API too. `pnpm test:e2e` against a running `pnpm dev` needs `FAKE_TRANSLATOR=1 pnpm dev`, or the automatic translation test fails.

### Analytics

PostHog (US cloud) records page views and referrers on public pages, and nothing else (`src/analytics.ts`). It sets no cookies and uses no browser storage. Autocapture, session recording, surveys, feature flags and loading further scripts are off in the code, so PostHog's project settings can't turn them on. The script and events go through `/ingest` on the site's own domain (rewrites in `next.config.ts`), so ad blockers don't hide visits.

It loads only on Vercel's production deployment (`VERCEL_ENV=production`) with `NEXT_PUBLIC_POSTHOG_KEY` set, or anywhere with `ENABLE_ANALYTICS=1`. Public pages render at build time, so both must be set when the app is built; the Dockerfile takes them as build arguments. In PostHog's project settings, turn on "Discard client IP data".

### Language and indexing

English is at the root and Spanish under `/es`. The browser's language is never used. The language switch sets a one-year `language` cookie, the only cookie on public pages, and a visitor who arrives at `/` with `language=es` is sent to `/es` (`src/proxy.ts`).

Every response is sent with `X-Robots-Tag: noindex` until launch (`next.config.ts`). `/sitemap.xml` (`src/app/sitemap.ts`) lists the pages to index, and `/robots.txt` points to it and blocks nothing, because a crawler has to fetch a page to see its `noindex`. A new public page needs an entry in the sitemap, and its own title and description.
