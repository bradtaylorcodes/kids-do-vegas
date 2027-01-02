# Operations

Manual procedures and one-time setup for production and previews. Setup and configuration are in the [README](../README.md).

## Preview databases

Each preview deployment gets its own Neon database branch, `preview/<git branch>`, copied from production by Vercel's Neon integration ([ADR 0003](adr/0003-preview-deployments-instead-of-staging.md)). The integration only deletes it once Vercel deletes the git branch's last deployment, which can take months, so `.github/workflows/neon-preview-cleanup.yml` deletes it when the pull request is merged or closed. A branch that doesn't exist is skipped.

The workflow needs the repository variable `NEON_PROJECT_ID` (Neon project settings) and secret `NEON_API_KEY` (Neon → Account Settings → API Keys), and fails if either is missing.

## Scheduled jobs

Jobs run through Payload's job runner, `GET /api/payload-jobs/run`. It only runs for a request with `Authorization: Bearer $CRON_SECRET` and refuses everything else with 401, including the signed-in Editor.

In production, Vercel Cron calls the runner every hour (`crons` in `vercel.json`) and sends the secret itself. Any other scheduler can do the same by calling the endpoint with the header ([ADR 0001](adr/0001-nextjs-and-payload.md)). Each call queues and runs the no-op `heartbeat` job. Completed jobs are kept, and the Editor sees them in the admin under **Job Runs**.

Vercel Cron only runs on production, so trigger the runner by hand on a preview. Previews are behind deployment protection, so also send a protection bypass token (Vercel project settings → Deployment Protection → Protection Bypass for Automation):

```sh
curl -H "Authorization: Bearer $CRON_SECRET" \
  -H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET" \
  https://<preview-url>/api/payload-jobs/run
```

Locally, the same call works against `http://localhost:$PORT` with the `CRON_SECRET` from `.env`.

## Importing a research batch

`pnpm batch:import` creates a batch's `ready` Listings, and higher-risk ones the Editor marked all right, as drafts ([how batches work](batches/README.md)). Run it on the computer that has the batch's saved `pages/` and `review.json`, because it repeats every check first.

It needs the schema and the Amenities, so deploy first. It uses the database `DATABASE_URL` points at, and refuses one on another computer unless `--host` names it. A preview's host differs from production's: check it in Neon before you run this. It also needs a `PAYLOAD_SECRET`; the local one in `.env` is fine.

1. **Preview.** This only reads:

   ```sh
   DATABASE_URL='<connection string>' pnpm batch:import docs/batches/parks-trial --host=<database host>
   ```

2. **Import.** Run the same command with `--write`. It creates everything or, if anything fails, nothing. Running it again skips what is already there.
3. **Check** a sample of about 10 in the admin. Filter **Listings** by **Source > ID at the Source** contains `parks-trial/` (the batch's folder name) and **Status** equals **Draft**. Each has its evidence under **Evidence**. If you find a serious error, publish none of them.
4. **Publish.** With that filter on, so another batch's drafts aren't included, select every Listing (the checkbox in the header, then **Select all** if there is more than one page). Check that the number selected is the number imported, less any you deleted or already published, then **Publish**. The site updates right away and each Listing is translated into Spanish.
5. **Check the translations** under **Job Runs**. A failed or unfinished one is retried by the hourly job, 10 at a time.

A deleted import is created again by the next run. To drop one for good, change its `decision` in `candidates.csv`. A preview's copy of the database is deleted with its pull request, so an import there never reaches production.

## Re-translating Automatic Listings

Published Automatic Listings are normally translated again only when their English text changes. After changing the translator's instructions (`src/translation/anthropicTranslator.ts`) or the reference Spanish terms (`src/seed/reference.ts`), use `pnpm translate:requeue` to queue fresh `translateListing` jobs without changing any English text. Because the cache key includes the instructions, the new jobs won't reuse older cached Spanish.

Like `pnpm batch:import`, both translation commands use `DATABASE_URL` and refuse a remote database unless `--host` names it. They also need `PAYLOAD_SECRET` (the local one in `.env` is fine). Pass Listing IDs at the end to limit either command to specific Listings.

1. **Test new instructions before deploying (optional, read-only).** Run the current instructions against the real model and print a before/after comparison without writing to the database or cache:

   ```sh
   ANTHROPIC_API_KEY='<api key>' DATABASE_URL='<connection string>' \
     pnpm translate:preview --host=<database host>
   ```

2. **Deploy** the updated instructions first, so the live job runner uses them.
3. **Preview what will be queued.** This only reads, and skips Edited Listings, drafts, published Listings with a newer draft, and Listings that already have a pending translation job:

   ```sh
   DATABASE_URL='<connection string>' pnpm translate:requeue --host=<database host>
   ```

4. **Queue the jobs.** Run the same command with `--write`:

   ```sh
   DATABASE_URL='<connection string>' pnpm translate:requeue --host=<database host> --write
   ```

5. **Run and check the jobs.** The hourly cron processes 10 jobs per run (or trigger `GET /api/payload-jobs/run` with `Authorization: Bearer $CRON_SECRET` as shown under **Scheduled jobs**). Running through the live app refreshes cached public pages automatically. Confirm completion under **Job Runs** in the admin.

## Retiring a launch Area, Category or Amenity

The reference seed recreates any launch Area, Category or Amenity whose slug is missing, so deleting one in the admin only lasts until the next deploy. To retire one for good:

1. Remove its entry from `referenceAreas`, `referenceCategories` or `referenceAmenities` in `src/seed/reference.ts`, and deploy that change.
2. Then delete the record in the production admin. Previews copy production's database, and `pnpm seed` rebuilds local and CI databases from the seed list, so neither brings it back.

Do step 1 first: a deploy between the two steps would recreate the record.

To only stop offering an Amenity for a Category, remove it from the Category in the admin. The seed doesn't put it back.

This is manual for now and should be automated later, for example by having the seed skip records the Editor has deleted.
