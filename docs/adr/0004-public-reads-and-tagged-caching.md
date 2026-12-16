# Public reads through one data layer, cached by collection tag

Public pages read Payload only through `src/data/`, with one function per thing a page shows. Each function caches its result with `unstable_cache`, tagged with every collection the result contains. A shared hook on each public collection calls `revalidateTag(<collection>, { expire: 0 })` on every change or delete, so the next request after a save re-renders the affected pages in both languages. Pages stay static, and hooks don't need to know which URLs show which records.

## Decisions

- **Visibility comes from the access rules.** Data functions call the Local API with `overrideAccess: false` and no user. The collections' `read` rules already define what visitors see (published, and for Events not Hidden), so the public pages and the REST API share one definition instead of each filtering separately.
- **Tags are per collection, not per record or locale.** Editing one Resource refreshes every page that shows Resources. With a few hundred Listings and little traffic, the extra re-renders cost nothing. Per-record tags would make list pages carry one tag per record, and a slug change would have to clear both the old and the new slug. Locale tags would miss edits that reach the other language through Payload's locale fallback.
- **A function tags every collection in its result, including relationships.** An Event detail tags `events`, `locations`, `areas` and `organizations`. One wrapper (`cachedRead(collections, fn)`) applies the cache, the tags and the cache key, so a function can't cache without declaring its tags.
- **Every save revalidates, drafts included.** The hook runs on `afterChange` and `afterDelete` for Resources, Events, Areas, Categories, Locations and Organizations, without checking whether the published version changed. An unnecessary re-render is cheaper than getting unpublishing wrong. Users, Problem Reports and Job Runs are never public and have no hook.
- **The next visitor sees the change** (`expire: 0`, not `'max'`). The Editor usually opens the page right after saving, and a stale page would look like a bug. `updateTag` would do this too, but it only works in Server Actions, and Payload's saves arrive through Route Handlers.
- **Event reads also expire hourly**, so Events that have ended drop off lists without a save.
- **Each deploy starts with an empty cache.** `unstable_cache` entries outlive a deploy on Vercel, so `cachedRead` puts the deployment ID in every cache key. Otherwise a deploy that changes a query, or a migration that changes data, would keep serving the old results. Off Vercel the entries live in `.next/cache`, which a rebuild keeps too, so there the key holds a value written into each build instead (`next.config.ts`).
- **Saves outside a request don't revalidate.** `pnpm seed`, `seed:reference`, `create-editor` and the tests save without a Next request, where `revalidateTag` throws (`Invariant: static generation store missing`). The hook catches that error and nothing else. Deploys build after seeding, so nothing is lost. Likewise `cachedRead` reads uncached outside a request, where `unstable_cache` throws (`Invariant: incrementalCache missing`), and catches only that. Collectors run inside `/api/payload-jobs/run`, so their saves do revalidate.
- **No preview or draft viewing for now.** If it's added later, Draft Mode bypasses the cache.

## Considered Options

- **Cache Components (`cacheComponents`, `'use cache'`, `cacheTag`)**: Next 16's recommended way, with the same tag design. A spike (#48) showed that the public side works, but the setting is app-wide and breaks Payload 3.94.2's admin. Opening an existing document crashes ("Maximum update depth exceeded" in Payload's `DocumentView`), with or without Partial Prefetching. Keeping hidden earlier routes in `<Activity>` breaks end-to-end tests whose selectors also match the hidden copy. The dev server logs prerender errors from inside Payload's admin layout. Revisit once Payload supports Cache Components: replacing the inside of `cachedRead` should be the whole migration.
- **`revalidatePath` per URL**: no data cache, and hooks list the affected pages. Rejected because every hook would need the URL map, including the Spanish paths and every list page a record appears on, and it would fall out of date without warning when pages are added.
- **Each page querying Payload directly**: rejected because the visibility and locale rules would drift apart between pages.

## Consequences

- `src/data/` is the only place public pages read Payload. A page that calls `payload.find` itself bypasses both the cache and its revalidation.
- Leaving a collection out of a function's tags leaves pages stale without any warning. #25 adds an integration test for the relationship case: editing a Location refreshes an Event that shows it.
- On several instances without a shared cache handler, a revalidation only reaches the instance that handled the save. Vercel shares it. A self-hosted move with more than one instance would need a shared cache handler (ADR 0001).
