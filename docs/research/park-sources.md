# Sources for the parks trial

Research for the first step of [#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96): can county and city data supply the parks trial? All sources were read on 2026-12-26. This is a reading of published terms, not legal advice.

## Summary

- **Candidate list: use the county's Parks layer**, for names and addresses only. No published restriction was found, but no explicit reuse licence either. It was last edited in October 2022 and has no Amenities, so it can't show that a park is still open.
- **Facts: use official park pages.** The City of Las Vegas, Clark County and Boulder City sites permit it in robots.txt.
- **Henderson's open data covers its parks.** It has addresses, phone numbers and Amenities. Its website can't be read automatically.
- **North Las Vegas needs a real browser.** Its site and Henderson's both answer plain automated requests, including for robots.txt, with HTTP 403. On 2027-01-01 the Editor dropped the rule against getting past that, so the agent opens North Las Vegas pages in a real browser. No open data for its parks was found.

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
| [bcnv.org](https://www.bcnv.org/robots.txt) | Allows general pages to AI crawlers, but not search, calendar, FAQ or map pages. Asks for 10 seconds between requests | None published. No terms link in the footer or site map | Use, facts only, 10 seconds apart |
| cityofhenderson.com | HTTP 403 | HTTP 403 | No automated requests. Use the city's open data instead |
| [Henderson open data](https://gis-hendersonnv.opendata.arcgis.com/), served from maps.cityofhenderson.com | None on the data service (404). The portal asks for 60 seconds between requests | The Parks licence disclaims accuracy and doesn't restrict reuse | Use |
| cityofnorthlasvegas.com | Allows public pages (read in a browser on 2027-01-01) | The Editor found none against using the content | Use, facts only, opened in a real browser |

## Official park directories

Read on 2026-12-27 for the [candidate list](../batches/parks-trial/candidates.csv). These are newer than the county layer, so they decide which Las Vegas and county parks are listed. The layer fills in addresses and map positions.

- **Las Vegas:** the [parks page](https://www.lasvegasnevada.gov/Residents/Parks-Facilities) links to a page per park. The one checked in full (Aloha Shores) lists its address and Amenities. The parks page also names the water play areas, open "by May 1" to Sept. 30.
- **Clark County:** the [Parks Locator](https://parkslocator.clarkcountynv.gov/Search) lists 113 parks with a page each, a community and searchable features. It has no robots.txt (404) and its privacy page is a blank template, so the county site's terms are the closest guide.
- **Boulder City:** the [Facilities page](https://www.bcnv.org/Facilities) has a page per facility. Its first results page was read, not the full list.

## Found while researching the parks

Read on 2026-12-27.

- **The 2022 layer has wrong addresses.** The city's own pages give 7207 N. Buffalo Drive for Centennial Hills Park (the layer says 7101) and 9200 Tule Springs Road for Floyd Lamb Park (the layer says 9600).
- **County splash pad seasons aren't published.** The Parks Locator doesn't mention seasons. A [March 2026 news release](https://www.clarkcountynv.gov/news/031926-splash-pads-open) says they opened early, on March 20, but gives no usual dates. Its list of splash pads leaves out Battle Born and James Regional, whose Parks Locator pages say they have one.
- **City water play has one season:** open by May 1, closed Sept. 30, 10 a.m. to 8 p.m. The [parks page](https://www.lasvegasnevada.gov/Residents/Parks-Facilities) lists which parks have it.
- **Cragin Park's page is out of date.** It still says the park closed on Aug. 7, 2024. The city's [2025 annual report](https://files.lasvegasnevada.gov/parks-recreation/2025/PRCA-2025-Annual_Report-compressed.pdf) says the renovation is complete, and the Editor confirmed it's open.
- **Hartke Park's address:** the 2022 layer says 1900 E. Tonopah Ave. The city's park page and splash pad list, read on 2027-01-01, both say 1700 N. Bruce St.
- **North Las Vegas has one set of hours for all its parks,** 6 a.m. to 11 p.m. daily, and one splash pad season, May 1 to September 30.
- **Parks Locator features are icons.** Their names are only in the image titles, which `pnpm batch:save` keeps.

## Not yet checked

- Henderson's website terms and robots.txt, which need reading in a browser before its pages are used.
- Whether the other parks in the 2022 layer for Henderson, North Las Vegas and Boulder City are still open. The six trial parks in Henderson and Boulder City were found in current city sources.

