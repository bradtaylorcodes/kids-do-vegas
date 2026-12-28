# Kids Do Vegas

One Next.js app with Payload CMS v3 inside it, on Postgres. Setup, deploys and configuration are in `README.md`; manual procedures for production and previews (preview databases, triggering jobs, importing research batches, retiring Areas, Categories and Amenities) are in `docs/operations.md`.

## Development

```sh
docker compose up -d    # local Postgres on :5432
pnpm seed               # drop and rebuild the local database with sample data
pnpm dev                # app on http://localhost:3000, admin at /admin
```

Sign in to the admin as `editor@kidsdovegas.test` / `local-editor-password` (local only).

- Run `pnpm verify` before calling work done.
- `pnpm test` runs against a real Postgres database. Never mock the database. Run one file with `pnpm test tests/int/users.int.spec.ts`.
- `pnpm test:e2e` runs `pnpm seed` first, then reuses a running `pnpm dev`. The revalidation tests need a production build and the analytics tests need analytics loaded, so both fail against plain `pnpm dev`. To run everything as CI does, stop `pnpm dev` and follow the README.
- Until we have real data, there's no need to migrate existing records or preserve sample data across schema changes. If the local database is out of date, run `pnpm seed` to rebuild it.
- CI and deploys still require schema migrations. After changing a collection's fields, run `pnpm migrate:create <name>` and commit the generated files. Then run `pnpm generate:types` (and `pnpm generate:importmap` after changing admin components).

## Public pages

- Public pages live under `src/app/(frontend)/[locale]`: English at the root, Spanish under `/es`. A new public section needs an entry in `pathnames` (`src/i18n/routing.ts`) and its own `hreflang` links (`localeAlternates` in `src/i18n/metadata.ts`).
- Site text is in `messages/en.json` and `messages/es.json`, translated by hand. Add every key to both. Listing content is translated in Payload.
- Public pages read Payload only through `src/data/`, one function per thing a page shows, each wrapped in `cachedRead` ([ADR 0004](docs/adr/0004-public-reads-and-tagged-caching.md)). A page that calls Payload itself is never refreshed after a save.

## Jobs and email

- Jobs are defined under `src/jobs` and registered in `src/payload.config.ts`.
- Tests never send email. Read what was sent with `capturedEmails()` and reset with `clearCapturedEmails()`.
- Tests never call the Anthropic API: they set `FAKE_TRANSLATOR=1`, which puts "[es] " before each field. Read its requests with `fakeTranslations()` and make it fail with `failFakeTranslations()`. The sample seed writes with `skipAutomaticTranslationContext`, so its Listings keep the Translation Status it gives them.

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
