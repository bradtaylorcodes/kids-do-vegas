# Search engine spike (#83)

Throwaway. Findings and the recommendation are on #83. Nothing here is wired into pages.

```sh
# Typesense 30.2. Under podman it needs the host network and a loopback peering address,
# or the single node never becomes ready.
podman run -d --name spike83-typesense --network host -v "$PWD/spike/.data/ts:/data:Z" \
  docker.io/typesense/typesense:30.2 --data-dir /data --api-key=spike --peering-address 127.0.0.1

pnpm seed                              # sample seed (use a spare DATABASE_URL: it drops the database)
pnpm payload run spike/export.ts       # Directory reads in both languages -> spike/.data/listings.json
pnpm exec tsx spike/checks.ts          # index into listings_en / listings_es, run the #58 checks
bash spike/meilisearch.sh              # Meilisearch 1.60.2's two gaps, for comparison
```

- `export.ts` reads through the same `src/data/browse.ts` functions `searchDirectory` uses.
- `typesense.ts` turns each Listing into a document and builds `filter_by` from the filters.
  It adds three fixtures the seed lacks: a child Category, a mid-month season, and a
  season that spans New Year.
- `checks.ts` prints PASS/FAIL for each behaviour, with the titles it got.
