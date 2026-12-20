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

## Retiring a launch Area or Category

The reference seed recreates any launch Area or Category whose slug is missing, so deleting one in the admin only lasts until the next deploy. To retire one for good:

1. Remove its entry from `referenceAreas` or `referenceCategories` in `src/seed/reference.ts`, and deploy that change.
2. Then delete the record in the production admin. Previews copy production's database, and `pnpm seed` rebuilds local and CI databases from the seed list, so neither brings it back.

Do step 1 first: a deploy between the two steps would recreate the record.

This is manual for now and should be automated later, for example by having the seed skip records the Editor has deleted.
