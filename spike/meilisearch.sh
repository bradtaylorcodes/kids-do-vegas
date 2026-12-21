#!/usr/bin/env bash
# Throwaway (#83 spike). Shows Meilisearch's two gaps for us, against
#   podman run -d --name spike83-meili --network host docker.io/getmeili/meilisearch:v1.60.2 \
#     meilisearch --master-key=spikespikespikespike --no-analytics
# 1. Arrays of objects are flattened: slug and season can match on different elements.
# 2. No Spanish stemming: "bibliotecas" misses "biblioteca" with typos off.
set -euo pipefail
M=${MEILI_URL:-http://localhost:7700}
H=(-H 'Authorization: Bearer spikespikespikespike' -H 'Content-Type: application/json')
titles() { python3 -c 'import sys,json;print([h["title"] for h in json.load(sys.stdin)["hits"]])'; }
curl -s "${H[@]}" "$M/version"; echo
curl -s "${H[@]}" -X PATCH "$M/indexes/t/settings" -d '{"filterableAttributes":[{"attributePatterns":["amenities.slug","amenities.from","amenities.to"],"features":{"filter":{"equality":true,"comparison":true}}}],"localizedAttributes":[{"attributePatterns":["*"],"locales":["spa"]}],"typoTolerance":{"enabled":false}}' >/dev/null
curl -s "${H[@]}" -X POST "$M/indexes/t/documents" -d '[{"id":1,"title":"Tarjetas de biblioteca","amenities":[{"slug":"splash-pad","from":122,"to":274},{"slug":"shade","from":1,"to":10}]}]' >/dev/null
sleep 2
echo 'Splash pad open on day 5 (should be []):'
curl -s "${H[@]}" -X POST "$M/indexes/t/search" -d '{"q":"","filter":"amenities.slug = \"splash-pad\" AND amenities.from <= 5 AND amenities.to >= 5"}' | titles
echo '"bibliotecas", typos off (should find biblioteca):'
curl -s "${H[@]}" -X POST "$M/indexes/t/search" -d '{"q":"bibliotecas","locales":["spa"]}' | titles
