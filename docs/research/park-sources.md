# Sources for the parks trial

Research for the first step of [#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96): can county and city data supply the parks trial? All sources were read on 2026-12-26. This is a reading of published terms, not legal advice.

## Summary

- **Candidate list: use the county's Parks layer**, for names and addresses only. No published restriction was found, but no explicit reuse licence either. It was last edited in October 2022 and has no Amenities, so it can't show that a park is still open.
- **Facts: use official park pages.** The City of Las Vegas, Clark County and Boulder City sites permit it in robots.txt.
- **Henderson and North Las Vegas need saved pages.** Both sites answer automated requests, including for robots.txt, with HTTP 403. We don't work around the block. Under #96's source rules their parks can still be included, using pages the Editor opens and saves, data from the cities, or other official sources. The Editor checks each city's terms in a browser first.

## Candidate data

[Clark County Parks layer](https://services2.arcgis.com/MLoS3Qx4BXmDoTIY/arcgis/rest/services/Parks/FeatureServer), described as "parks from all jurisdictions". The count is of rows, not parks: some parks have several rows.

| Jurisdiction | Rows | Distinct names | Address without a street number (or blank) |
|---|---|---|---|
| Clark County | 152 | 129 | 19 |
| Las Vegas | 76 | 75 | 3 |
| Henderson | 64 | 64 | 0 |
| North Las Vegas | 36 | 36 | 1 |
| Boulder City | 19 | 19 | 2 |

- `PKSTATUS` is 1 for most rows, but 21 county rows are 2, 5 are 3, and 3 Las Vegas rows are 4. The meaning is undocumented in the layer. Don't treat it as open or closed.
- The county list includes places outside the service area, such as Laughlin. Mesquite has its own layer, not counted above.
- Addresses often lack a city or ZIP code.

The City of Las Vegas also publishes [Park Features](https://services1.arcgis.com/F1v0ufATbBQScMtY/arcgis/rest/services/Park_Features_PRD/FeatureServer) and [Playgrounds](https://services1.arcgis.com/F1v0ufATbBQScMtY/arcgis/rest/services/Playgrounds_PRD/FeatureServer) layers. They are asset inventories. They may help cross-check playgrounds, but their contents have not been assessed.

## Terms and robots.txt

| Source | robots.txt | Terms | Result |
|---|---|---|---|
| County Parks layer | Data host returns "Invalid URL" (403) for robots.txt, so no rules are published | Layer has no licence text. The county's [free GIS data page](https://www.clarkcountynv.gov/government/departments/geographic_info_systems/services/free-gis-data1) says "for reference only" and "WITHOUT WARRANTY". Data it sells has separate resale limits | Use for candidates, not as proof |
| [clarkcountynv.gov](https://www.clarkcountynv.gov/robots.txt) | Allows everything | [Content is copyrighted](https://www.clarkcountynv.gov/government/privacy_policy.php); permission is needed for images and graphics | Use, facts only |
| [lasvegasnevada.gov](https://www.lasvegasnevada.gov/robots.txt) | Allows public pages | [Terms](https://www.lasvegasnevada.gov/terms) bar overloading the site and obtaining material not intentionally made available | Use, facts only |
| Las Vegas map layers | Data host returns "Invalid URL" (403) for robots.txt, so no rules are published | The [open data policy](https://files.lasvegasnevada.gov/open-data/CLVOpenDataPolicy.pdf) puts Open Data Portal datasets in the public domain, subject to portal terms that were not found. It was not confirmed that these layers are on the portal | Cross-check only |
| [bcnv.org](https://www.bcnv.org/robots.txt) | Allows general pages to AI crawlers, but not search, calendar, FAQ or map pages. Asks for 10 seconds between requests | Not yet read | Read the terms before use |
| cityofhenderson.com | HTTP 403 | HTTP 403 | No automated requests. Use pages the Editor saves, once the Editor has checked the terms |
| cityofnorthlasvegas.com | HTTP 403 | HTTP 403 | No automated requests. Use pages the Editor saves, once the Editor has checked the terms |

## Official park directories

Read on 2026-12-27 for the [candidate list](../batches/parks-trial/candidates.csv). These are newer than the county layer, so they decide which Las Vegas and county parks are listed. The layer fills in addresses and map positions.

- **Las Vegas:** the [parks page](https://www.lasvegasnevada.gov/Residents/Parks-Facilities) links to a page per park. The one checked in full (Aloha Shores) lists its address and Amenities. The parks page also names the water play areas, open "by May 1" to Sept. 30.
- **Clark County:** the [Parks Locator](https://parkslocator.clarkcountynv.gov/Search) lists 113 parks with a page each, a community and searchable features. It has no robots.txt (404) and its privacy page is a blank template, so the county site's terms are the closest guide.
- **Boulder City:** the [Facilities page](https://www.bcnv.org/Facilities) has a page per facility. Its first results page was read, not the full list.

## Found while researching the first 21 parks

Read on 2026-12-27.

- **The 2022 layer has wrong addresses.** The city's own pages give 7207 N. Buffalo Drive for Centennial Hills Park (the layer says 7101) and 9200 Tule Springs Road for Floyd Lamb Park (the layer says 9600).
- **County splash pad seasons aren't published.** The Parks Locator doesn't mention seasons. A [March 2026 news release](https://www.clarkcountynv.gov/news/031926-splash-pads-open) says they opened early, on March 20, but gives no usual dates. Its list of splash pads leaves out Battle Born and James Regional, whose Parks Locator pages say they have one.
- **City water play has one season:** open by May 1, closed Sept. 30, 10 a.m. to 8 p.m. The [parks page](https://www.lasvegasnevada.gov/Residents/Parks-Facilities) lists which parks have it.
- **Cragin Park may still be closed.** Its page says it closed on Aug. 7, 2024 for a year. No official reopening notice was found.
- **Parks Locator features are icons.** Their names are only in the image titles, which `pnpm batch:save` keeps.

## Not yet checked

- Boulder City's terms. No terms link was found on the pages read.
- Henderson's and North Las Vegas's terms, which the Editor needs to read in a browser.
- Whether the parks in the 2022 layer for Henderson, North Las Vegas and Boulder City are still open.
- Sources for the 5 healthcare or assistance Listings.
