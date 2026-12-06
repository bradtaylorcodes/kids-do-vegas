# Nevada Division of Social Services (dss.nv.gov) as a data source

Research into whether the website of the Nevada Division of Social Services (DSS, formerly the Division of Welfare and Supportive Services, DWSS) at dss.nv.gov can be scraped for Kids Do Vegas, and whether it should be. It covers what the site has that's relevant, its robots.txt and terms, technical obstacles, alternatives, and a recommendation. All pages were accessed on 2026-12-05 unless noted. About 30 pages and files were fetched one at a time, a few seconds apart. Nothing was submitted, no accounts were created, and no one was contacted.

## Summary

- **Legally, scraping is possible but brings little benefit.** robots.txt blocks only the CMS admin and utility paths. Neither DSS nor the state portal has a terms of use page, and nothing published forbids scraping. The footer claims "Copyright © 2026 State of Nevada - All Rights Reserved", and Nevada law lets the state hold copyright in its publications (NRS 344.070). The useful content is mostly facts: addresses, phone numbers, hours, and program names. Inference, not legal advice: US copyright doesn't protect bare facts, but the descriptive text does carry that copyright notice, so write descriptions yourself instead of copying them.
- **Technically, it's easy.** The site is server-rendered HTML on Optimizely (formerly Episerver) CMS, hosted on Azure behind Cloudflare. It served plain `curl` and a `python-requests` user agent without a challenge. Office lists are simple `<h2>` plus `<p>` blocks. The only obstacles are cosmetic. There is no sitemap. 404 pages return a page titled "Designation of Authorized Representative". Old DWSS URLs redirect with 301s, and PDF paths are named inconsistently.
- **Practically, there's little worth collecting.** The relevant content is about 5–8 Valley-wide program Resources (SNAP, Summer EBT, child care subsidy, Medicaid, TANF, energy assistance, child support) and about 10 Clark County office Locations. That is a one-afternoon hand-entry job, and the content changes a few times a year, not daily. One example of a change: the Spring Mountain office "will be closing permanently January 29, 2027".
- **The most valuable dataset isn't on dss.nv.gov.** Licensed child care facilities are in a separate vendor licensing system (Aithent). dss.nv.gov publishes only monthly *count* PDFs. DSS doesn't publish an open data portal, API, or RSS feed.

**Recommendation:** don't build a Collector for dss.nv.gov. Enter its handful of programs and Southern Nevada offices by hand as Editor-reviewed Resources with Last Verified dates, and recheck them as part of normal verification. The dss.nv.gov pages are also good to cite as the authoritative "how to apply" links. If anything here becomes an automated Source later, make it the child care licensing data, through a records request or a data-sharing request to DSS Child Care Licensing, not a scrape.

## 1. What the site has, and how it's built

**Name and domain.** The site calls itself "Department of Human Services, Division of Social Services" (https://www.dss.nv.gov/). `https://dwss.nv.gov/` answers with `302` from a server identifying as `BigIP` to `https://dss.nv.gov/`, which answers with `301` to `https://www.dss.nv.gov/`. Legacy DWSS content paths still exist on the new domain. For example, `/uploadedFiles/dwssnvgov/...` PDFs `301` to `/siteassets/dwss.nv.gov/...`, and some links on the site still point at `https://dwss.nv.gov/uploadedFiles/...` (https://www.dss.nv.gov/programs/child-care-licensing-ccl/). Email addresses are shown as `@dss.nv.gov`, but some `mailto:` links still use `@dwss.nv.gov` (https://www.dss.nv.gov/contact/).

**Platform (from response headers and HTML).**

- Response headers on https://www.dss.nv.gov/ include `server: cloudflare`, `cf-cache-status: DYNAMIC`, an `EPiStateMarker` cookie (Episerver/Optimizely CMS), `ARRAffinity` cookies (Azure App Service), and an Application Insights `request-context`.
- The page loads `/Util/Find/epi-util/find.js` (Optimizely Search & Navigation), Alpine.js, Google Analytics, Siteimprove analytics, and the Google Translate widget.
- **Inference:** Spanish appears to come from the Google Translate widget, not from translated pages, so there is no official Spanish text to reuse. Some forms do exist as separate Spanish PDFs, for example "2151-WCS Solicitud para Desarrollo y Cuidado de Niños" (https://www.dss.nv.gov/access-nv/a-to-z/).
- **The content is in the HTML.** Every page I fetched returned its full text without JavaScript. Pages carry `article:published_time` metadata, for example `2026-11-03T19:05:57` on the southern offices page. The footer shows a site-wide "Last updated 12/02/2026" (https://www.dss.nv.gov/).

**Content relevant to Kids Do Vegas,** mapped to the launch Categories in `src/seed/reference.ts`:

| Page | What's there | Fit |
| --- | --- | --- |
| Social Services District Offices-South (https://www.dss.nv.gov/contact/welfare-district-offices-south/) | 11 offices: name, hours, address, phone, fax, and reschedule line. 10 are in the Las Vegas Valley, plus Pahrump. Includes "Spring Mountain District Office … This office will be closing permanently January 29, 2027". | Locations for a SNAP/benefits Resource (Food Assistance). |
| Contact (https://www.dss.nv.gov/contact/) | Links to Northern and Southern office lists for Child Support, Child Care, Energy Assistance (offices and intake sites), SNAP, TANF, Medicaid, and Social Services. Office hours are "Monday thru Friday 8:00am to 5:00pm, unless listed otherwise", plus a holiday list. | Index of office pages. |
| Child Care Southern Offices (https://www.dss.nv.gov/contact/child-care-southern-offices/) | One location, 2651 N. Green Valley Pkwy Suite 101, Henderson, run by The Children's Cabinet, which "provides Child Care Resource and Referral services only". | Childcare & Education. |
| SNAP (https://www.dss.nv.gov/programs/snap/) | How to apply, through Access Nevada or on paper, plus process and timelines. | Food Assistance, Valley-wide. |
| Summer EBT (https://www.dss.nv.gov/summer-electronic-benefit-transfer-s-ebt-program/) | "$120 per eligible school-aged child". The 2026 portal opened May 23, 2026 and applications ran "through August 9, 2026". | Food Assistance, kids-specific. Changes every year. |
| Child Care and Development Program (https://www.dss.nv.gov/programs/child-care/) | Subsidy program. Income limits "effective October 1, 2026", FAQ, CCDF State Plan 2025–2027, and contact details in Carson City. | Childcare & Education, Valley-wide. |
| Child Care Licensing (https://www.dss.nv.gov/programs/child-care-licensing-ccl/) | Explains licensing, links the facility search (see below), and has monthly capacity reports. | Childcare & Education. |
| Programs (https://www.dss.nv.gov/programs/) | SNAP, TANF, Medical, Child Care and Development, Child Care Licensing, Child Support, Energy. | Index. |
| Resources (https://www.dss.nv.gov/resources/) | A hand-kept list for SNAP ABAWD and Medicaid work requirements, with organizations such as Three Square and Nevada Partnership for Homeless Youth, and temporary mailing addresses at shelters. | Mostly adult-focused. The organizations listed are better sourced from their own sites. |
| A to Z (https://www.dss.nv.gov/access-nv/a-to-z/) | Index of about 240 PDF forms. | Not Listings. |

**PDFs vs HTML.** Office lists and program descriptions are HTML. Forms, income charts, and reports are PDFs. The A-to-Z page links 242 PDFs: 218 still on legacy `/uploadedFiles/dwssnvgov/` paths, which redirect, and the rest on `/siteassets/`. PDF names are inconsistent from month to month, for example `jan26-licensing-numbers.pdf`, `febcclnumbers.pdf`, `03-march-2026-numbers-worksheet.pdf`, and `/siteassets/dwss.nv.gov/july-ccl-numbers.pdf` (https://www.dss.nv.gov/programs/child-care-licensing-ccl/nvchildcarecapacity/).

**Structure of the office pages.** Each office is an `<h2>` holding the name and hours in one string ("Belrose District Office - Hours 7:00am to 5:00pm"), followed by one `<p>` with `<br>`-separated address and phone lines. There is no schema.org or other structured markup (`view-source` of https://www.dss.nv.gov/contact/welfare-district-offices-south/). A parser would have to split free text, and notices like the Spring Mountain closure are written inline in the same `<h2>`/`<p>` blocks.

**URL stability.** The Contact page links to both old-style URLs (`/Contact/Welfare_District_Offices-South/`) and new slugs (`/contact/welfare-district-offices-south/`). The old ones `301` to the new ones. Old DWSS paths such as `/Care/CCL/Licensing-Info/Reports/NVChildCareCapacity/` also redirect (to `/programs/child-care-licensing-ccl/nvchildcarecapacity/`). **Inference:** the site was migrated recently from the old DWSS site and kept redirects, so URLs look stable now, but page slugs have already changed once.

**Child care facility search: not on dss.nv.gov.** "Find a Child Care Facility" tells users to open an external search and "select 'Child Care Program' under the Business Unit menu" (https://www.dss.nv.gov/programs/child-care-licensing-ccl/find-a-child-care-facility/). The button links to `https://nvdpbh.aithent.com/Protected/LIC/LicenseeSearch.aspx?Program=HF&PubliSearch=Y...`, a vendor (Aithent) licensing system. That host's `/robots.txt` returns an error page, not a robots file. I didn't use the search. The monthly "Child Care Capacity" PDFs give only facility *counts* "by facility type by county and city", not a facility list (https://www.dss.nv.gov/programs/child-care-licensing-ccl/nvchildcarecapacity/).

## 2. robots.txt and sitemap

**robots.txt** (https://www.dss.nv.gov/robots.txt), verbatim:

```
User-agent: *
Disallow: /episerver/
Disallow: /ui/
Disallow: /utils/

User-agent: SiteimproveBot
Allow: /

User-agent: SiteimproveBot-Crawler
Allow: /
```

All public content paths are allowed. There's no `Crawl-delay` (compare Nevada 211's `Crawl-delay: 600`, [research](nevada-211.md)) and no `Sitemap:` line.

**Sitemap: none found.** `https://www.dss.nv.gov/sitemap.xml` returns HTTP 404. Its HTML body is titled "Designation of Authorized Representative", with `<meta name="robots" content="noindex, nofollow">`. Other missing URLs (`/rss/`, `/feed/`, `/terms-of-use/`, `/disclaimer/`) return the same 404 page. **Inference:** the CMS's 404 page has the wrong title, so a scraper must rely on the status code, not the page content. The site's "Learn more about child care facility types" link also points to `/designation-of-authorized-representative/` (https://www.dss.nv.gov/programs/child-care-licensing-ccl/), which looks like the same misconfiguration.

## 3. Terms, copyright, and reuse

**No terms of use page.** The footer links only "Privacy Policy" (to nv.gov), "ADA Technology And Accessibility Guidelines", "Web Style Standards", "ADA Assistance" and "Nevada Digital Accessibility" (https://www.dss.nv.gov/). `/terms-of-use/` and `/disclaimer/` on dss.nv.gov return 404, and so do `https://www.nv.gov/terms`, `/terms-of-use` and `/disclaimer`. **Confirmed: nothing at the linked or common URLs. Not confirmed: that no terms page exists anywhere, since there is no sitemap to check against.**

**Copyright notice.** Every page footer reads "Copyright © 2026 State of Nevada - All Rights Reserved" (https://www.dss.nv.gov/).

**State privacy policy** (https://www.nv.gov/privacy-policy, "State of Nevada Online Privacy Policy - Effective Date 11/25/2022"). This applies to "all state Internet sites". It says nothing about scraping, automated access, or reuse of content. Relevant clauses:

- 6.4 Information Disclaimer: "Information provided on state of Nevada web sites is intended to provide immediate access to public information." The state "expressly deny any warranty of the accuracy; reliability or timeliness of any information published by this system … Any person who relies upon such information obtained from this system does so at his or her own risk."
- 6.2.1: the portal logs "the Internet Protocol ("IP") address of all computers accessing the portal".

**DSS's own privacy page** (https://www.dss.nv.gov/access-nv/your-privacy-matters-to-us/, "Revised Date: May 14, 2026") covers applicants' personal information in Access Nevada, not website content.

**Nevada law on copyright in state works.** NRS 344.070: "The State Printer may secure copyright under the laws of the United States in all publications issued by the State of Nevada, the copyright to be secured in the name of the State of Nevada." (https://www.leg.state.nv.us/nrs/NRS-344.html, revised 4/15/2026). The federal exclusion covers only federal works: "Copyright protection under this title is not available for any work of the United States Government" (17 U.S.C. § 105, https://www.law.cornell.edu/uscode/text/17/105). **Inference, not legal advice:** Nevada state web content is not public domain by default, and the state can claim and does claim copyright in it. Office addresses, phone numbers, hours, and program names are facts, which I understand to be generally outside copyright under US law, but I didn't research case law for this note. Program descriptions are prose, so Kids Do Vegas should write its own and link to the DSS page.

**No anti-scraping language** appears in anything I read: the DSS pages, their footer, or the nv.gov privacy policy.

## 4. Technical obstacles

- **Bot protection:** Cloudflare sits in front of the site (`server: cloudflare`, `cf-ray` headers), but no challenge appeared. A browser-like user agent, `curl`'s default user agent, and `python-requests/2.32` all got `200` on content pages. **Not verified:** how Cloudflare would treat sustained traffic. I made only about 30 spaced requests.
- **Rate limits:** none observed and none published.
- **Redirects:** `dwss.nv.gov` → `dss.nv.gov` → `www.dss.nv.gov`, plus `301`s from old DWSS paths and old-style `/Contact/...` URLs (section 1).
- **Rendering:** server-side HTML, no JavaScript needed. The exception is Access Nevada (https://accessnevada.nv.gov/public/landing-page), an Angular single-page app ("Your browser does not support JavaScript!") whose `/robots.txt` returns the app shell, not a robots file.
- **Parsing:** names, hours and closure notices are mixed into free-text `<h2>`/`<p>` blocks with no structured markup, and 404s don't look like 404s by content (section 2).

## 5. Alternatives

- **Open data portal: none found.** `data.nv.gov` and `opendata.nv.gov` don't resolve in DNS. dss.nv.gov links to no dataset, API, or feed, and `/rss/` and `/feed/` return 404.
- **DHS Office of Analytics.** A web search shows the Department of Human Services' Office of Analytics publishes dashboards and data portals, including a "Children and Families" portal and a WIC dashboard. **Not verified:** the pages I tried either reset the connection (https://dhhs.nv.gov/Programs/Office_of_Analytics/OFFICE_OF_ANALYTICS_-_DATA___REPORTS/) or returned 404 on dhs.nv.gov. From the search snippets, the content is program statistics, not service locations, so it probably doesn't help with Listings.
- **Child care facilities.** The authoritative list is in the Aithent licensing system (section 1), not on dss.nv.gov. The way to get it in bulk is to ask DSS Child Care Licensing, listed as "Phone: (702) 631-3037" with an "Email CCL" link on https://www.dss.nv.gov/programs/child-care-licensing-ccl/, or to make a public records request. **Not verified:** whether they would share a bulk export, or in what format.
- **Listservs.** The Child Care and Development Program offers email lists ("subscribe CHILDCARE PARENTS"), per https://www.dss.nv.gov/programs/child-care/. The Editor could subscribe to hear about changes such as new income limits, instead of polling the page.
- **Nevada 211 overlap.** Nevada 211 is a separate DHS program run by United Way of the Midlands ([research](nevada-211.md)). DSS lists "Nevada 211 - Varied Services" as a statewide resource (https://www.dss.nv.gov/resources/). **Inference:** a 211 data partnership would probably include DSS offices and programs among its records, so that's another reason not to build a DSS-specific Collector.

## 6. Recommendation and fit with the editorial model

**Don't build a Collector, and don't scrape.** It is technically easy and nothing published forbids it, but:

1. **The volume is small.** Kids Do Vegas would publish about 5–8 Resources from DSS (SNAP, Summer EBT, child care subsidy, Medicaid, TANF, energy assistance, child support), mostly Valley-wide, plus about 10 Southern Nevada office Locations attached to a benefits Resource. Entering that by hand takes a few hours, which is less than writing and maintaining a parser.
2. **It changes slowly and irregularly.** Office pages change a few times a year (the Spring Mountain closure on January 29, 2027 is one example), and Summer EBT dates change once a year. This fits Last Verified and Needs Verification (every 6 months) plus Problem Reports better than a daily Collector, which the PRD reserves for high-volume Event Sources (PRD goal 4).
3. **The Glossary's Collector is for Events.** Collectors pull Listings that change constantly. DSS content is all Resources and Locations, which the PRD treats as hand-entered and Editor-reviewed.
4. **The text would have to be rewritten anyway.** The prose is state-copyrighted and written for adult benefit applicants (eligibility rules, fraud reporting, work requirements). Kids Do Vegas needs short, family-focused descriptions with an Age Range and Cost Tier (Free) that the source doesn't provide.

**How to use it instead:**

- Hand-enter Resources under Food Assistance (SNAP, Summer EBT), Childcare & Education (child care subsidy, plus The Children's Cabinet referral office in Henderson), and possibly Healthcare (Medicaid). Set Cost Tier to Free and link each to its dss.nv.gov page and to Access Nevada for applying. Use dss.nv.gov as the "Source URL" for verification, not as a feed.
- Enter the Southern district offices as Locations, mapped to Areas (for example Henderson District Office → Henderson, Craig Road → North Las Vegas, Durango → Southwest/Enterprise). Leave out Pahrump, which is outside the Las Vegas Valley, and Spring Mountain, which is closing.
- Recheck when Last Verified passes 6 months, and also each spring for Summer EBT dates. Optionally subscribe to the DSS child care listserv.
- If child care facilities become a goal (a large, valuable Childcare & Education set), ask DSS Child Care Licensing for a data export, rather than automating the Aithent search.

**Suggested PRD wording (inference):** dss.nv.gov is not a Collector Source. Its programs and offices are a few slow-changing Resources and Locations, entered and verified by hand. robots.txt and the state's published terms don't forbid collection.

## Open questions

- Does any terms of use or content reuse policy exist for dss.nv.gov or nv.gov beyond the privacy policy? There's no sitemap to check against.
- Does the State of Nevada actually register or enforce copyright on agency web content under NRS 344.070, or is the footer notice boilerplate?
- How would Cloudflare treat a scheduled job (for example a weekly fetch of 10 pages)? This was only tested at very low volume.
- Would DSS Child Care Licensing provide a bulk list of licensed facilities (name, address, type, ages served, capacity), and on what terms? Does the Aithent public search have its own terms?
- What does the DHS Office of Analytics actually publish? The pages didn't load during this research.
- Do the Child Support, SNAP, TANF and Medicaid "Southern Offices" pages list different addresses from the district offices page, or the same offices? Only the district offices and child care pages were read.

## Sources

All accessed 2026-12-05.

- DSS homepage: https://www.dss.nv.gov/
- DSS robots.txt: https://www.dss.nv.gov/robots.txt
- DSS sitemap.xml (404): https://www.dss.nv.gov/sitemap.xml
- DWSS legacy domain (redirects): https://dwss.nv.gov/
- DSS Contact: https://www.dss.nv.gov/contact/
- DSS Social Services District Offices-South: https://www.dss.nv.gov/contact/welfare-district-offices-south/
- DSS legacy URL for the same (301): https://www.dss.nv.gov/Contact/Welfare_District_Offices-South/
- DSS Child Care Southern Offices: https://www.dss.nv.gov/contact/child-care-southern-offices/
- DSS Programs: https://www.dss.nv.gov/programs/
- DSS SNAP: https://www.dss.nv.gov/programs/snap/
- DSS Summer EBT: https://www.dss.nv.gov/summer-electronic-benefit-transfer-s-ebt-program/
- DSS Child Care and Development Program: https://www.dss.nv.gov/programs/child-care/
- DSS Child Care Licensing: https://www.dss.nv.gov/programs/child-care-licensing-ccl/
- DSS Find a Child Care Facility: https://www.dss.nv.gov/programs/child-care-licensing-ccl/find-a-child-care-facility/
- DSS Child Care Capacity Monthly Reports: https://www.dss.nv.gov/programs/child-care-licensing-ccl/nvchildcarecapacity/
- DSS Resources: https://www.dss.nv.gov/resources/
- DSS A to Z (forms index): https://www.dss.nv.gov/access-nv/a-to-z/
- DSS Public Information: https://www.dss.nv.gov/access-nv/public-information/
- DSS privacy page: https://www.dss.nv.gov/access-nv/your-privacy-matters-to-us/
- Example legacy PDF path (301 to /siteassets/): https://www.dss.nv.gov/uploadedFiles/dwssnvgov/content/Home/Features/Forms/2905-EG_Application%20for%20Assistance.pdf
- Aithent licensee search (linked, not used): https://nvdpbh.aithent.com/Protected/LIC/LicenseeSearch.aspx?Program=HF&PubliSearch=Y
- Aithent robots.txt (error page): https://nvdpbh.aithent.com/robots.txt
- Access Nevada: https://accessnevada.nv.gov/public/landing-page
- State of Nevada Online Privacy Policy: https://www.nv.gov/privacy-policy
- NRS chapter 344 (NRS 344.070): https://www.leg.state.nv.us/nrs/NRS-344.html
- 17 U.S.C. § 105: https://www.law.cornell.edu/uscode/text/17/105
- DHS Office of Analytics (connection reset, not read): https://dhhs.nv.gov/Programs/Office_of_Analytics/OFFICE_OF_ANALYTICS_-_DATA___REPORTS/
- Nevada 211 research note: [nevada-211.md](nevada-211.md)
