# Nevada 211 as a data source

Research into whether Nevada 211 (nevada211.org) can supply listings for Kids Do Vegas, and which of the PRD's reasons for ruling out automated collection ("their terms, technical limits, or unstructured content", [PRD](../PRD.md) section 3) actually applies. All pages were accessed on 2026-12-02 unless noted. About 20 pages and files were fetched one at a time. Nothing was submitted, no accounts were created, and no one was contacted.

## Summary

- **Terms: not the reason, as far as anything published goes.** nevada211.org has no terms of use page. The only legal text is a privacy policy, and it says nothing about scraping, automated access, copying or republishing. The footer has a bare copyright notice, "Copyright © 2026 Nevada 211". robots.txt allows the public pages but asks for `Crawl-delay: 600`, which is one request every 10 minutes. That is a clear "don't crawl us" signal but not a contractual term.
- **Technical limits: yes, this is the real blocker.** The resource listings are not in the HTML. Each category page is a WordPress page with an empty results container. JavaScript then fetches results from a WordPress AJAX endpoint, protected by a nonce, which proxies to the vendor (iCarol). Full records open on `prd.icarol.com` in an AngularJS single-page app. Getting the listings automatically would mean calling those internal endpoints, and the 10-minute crawl delay makes even polite crawling impractical.
- **Unstructured content: only partly.** The underlying records are structured. iCarol's record template has separate fields for addresses (with latitude and longitude), phones, weekday opening and closing times, taxonomy, and last verified date. But the fields Kids Do Vegas cares about most are free text in the template: eligibility (which is where ages would go), fees, the hours note, and the application process. No dedicated age field appears in the template.
- **The partnership route is real and well defined.** The directory runs on iCarol. iCarol customers can export their resources as CSV and issue read-only Resource API keys, according to 211's own integration docs. Nevada 211's FY26 report describes its relationship with the 211 National Data Platform as "engagement ... positioning Nevada 211 for future participation". That reads as not yet contributing data. Nevada 211 changed operators on 2026-07-01 (to United Way of the Midlands), so it is a fresh moment to ask.

**Suggested PRD wording (inference):** Nevada 211 is ruled out for automated collection because of technical limits (JavaScript-rendered results behind internal vendor endpoints, and a robots.txt crawl delay of 10 minutes), not because of its terms, which say nothing on the subject.

## 1. Terms of use, privacy, robots.txt

**No terms of use page.** The homepage footer and the link list have no terms, legal or disclaimer link (https://www.nevada211.org/). Requests to `/terms-of-use/`, `/terms/`, `/terms-and-conditions/` and `/disclaimer/` all redirect to the homepage. `/legal/` is a category page for legal-aid services, not a legal notice. The sitemap index named in robots.txt also redirects to the homepage, so I couldn't list every page to rule out a terms page elsewhere. **Confirmed: no terms page is linked or found at common URLs. Not confirmed: that none exists anywhere.**

**Privacy policy** (https://www.nevada211.org/privacy-policy/). This covers personal information collected from visitors and app users. It has no clause on scraping, automated access, crawling, copying, reproduction or licensing of directory content. I checked the full text for those terms. Relevant lines:

- Scope: "This Privacy Policy applies only to our online activities and is valid for visitors to our apps and website with regard to the information that they share and/or collect on Nevada 211."
- Contact: "If you have additional questions or require more information about our Privacy Policy, do not hesitate to contact us at communitystrong@uwmidlands.org."

**Copyright notice.** Every page footer reads "Copyright © 2026 Nevada 211" (https://www.nevada211.org/). No licence is stated.

**robots.txt** (https://www.nevada211.org/robots.txt), verbatim:

```
User-Agent: *
Disallow: /wp-login.php
Disallow: /wp-admin/
Disallow: /*?print=print*
Allow: /wp-admin/admin-ajax.php
Crawl-delay: 600

Sitemape: https://stateofnevada.wpengine.com/sitemap_index.xml
```

Note that `admin-ajax.php`, the endpoint the search uses, is explicitly allowed. The `Sitemape` typo is in the original.

**Search pages.** The category and search pages show no terms. The only notice on them is "Website visitors using an Edge browser may be unable to see some resources." (https://www.nevada211.org/children-services/camps/). The iCarol landing and record pages show no terms either. I couldn't reach iCarol's own support site to check for vendor terms (see Open questions).

**Inclusion/Exclusion Policy** (PDF linked from the FAQ, https://www.nevada211.org/wp-content/uploads/2026/07/Nevada-211-Inclusion_-Exclusion-Policy-1.2026.pdf). This governs which agencies get listed. It says nothing about third-party use of the data. It does show how the data is maintained: "maintains a comprehensive online Information and Referral (I&R) resource database which contains information about available community resources including details about the services provided and the conditions under which services [are provided]". It also says organizations are removed "After 4 attempts to update organizational information have failed to produce any response". Text extraction from the PDF dropped some organization names, so a few sentences are incomplete.

**Inference:** with no terms, the legal question becomes general copyright and the robots.txt signal, not a contract. Either way, the 10-minute crawl delay and the copyright notice argue for asking permission rather than collecting.

## 2. Data access: API, feeds, exports, partnerships

**What the site runs on (from the site itself):**

- **Website:** WordPress on WP Engine. robots.txt and internal links point to `stateofnevada.wpengine.com`. The SEO plugin is Rank Math PRO (HTML comment on the homepage).
- **Resource directory: iCarol.** A custom WordPress plugin, `icarol-resources`, at `/wp-content/plugins/icarol-resources/public/js/icarol-frontend.js?ver=3.2.0-v14-final`, sends searches to `https://www.nevada211.org/wp-admin/admin-ajax.php` with `action: 'icarol_search'`. The site's predictive search uses a WordPress REST route, `https://www.nevada211.org/wp-json/icarol/v2/search`. The "Advanced Search" menu link goes to `https://prd.icarol.com/landing.html?...&orgNum=89125&db=89125`, so Nevada 211's iCarol org number is 89125. Record links go to `https://prd.icarol.com/resourceview.html?orgNum=...&id=...&token=...` (https://www.nevada211.org/, https://www.nevada211.org/children-services/camps/).
- **Intake: WellSky.** The homepage links a web intake form at `hssnvprod.wellsky.com/assessments/?WebIntake=...` (https://www.nevada211.org/). This looks like client intake, not the resource directory.
- **Inference:** the plugin proxies searches to iCarol on the server, so Nevada 211 very likely already holds an iCarol Resource API key for its own website.

**Public API or feed from Nevada 211:** none published. Nothing on the site offers an API, data feed, export or data-sharing programme. The "Agency and Services Information" pages are only for agencies adding or updating their own listings (https://www.nevada211.org/agency-and-services-information/). **Confirmed: nothing published. Not confirmed: whether they would share on request.**

**What iCarol supports, per 211's own integration docs** (https://register.211.org/Home/ICarol, United Way Worldwide):

- "211s using iCarol have two options for exporting data from iCarol: manual and scheduled."
- "iCarol customers can manually export their data for free at any time. Scheduled exports may incur a cost."
- "iCarol provides one free scheduled export with a frequency of one month or longer (e.g. quarterly)."
- The format is "Resources in iCarol standard CSV", delivered as a zip file.
- iCarol's own article on its Resource API (https://na1support.icarol.com/portal/en/kb/articles/resource-api-30-4-2025-3) returned HTTP 403 to me, so I couldn't read it. A search-result snippet of that page said customer admins create API keys with configurable permissions (read-only keys for third-party apps, read-write keys for updates) and optional IP allowlisting. **That comes from a search snippet, not a page I read, so it is unverified.**

**WellSky**, in case the directory moves there or the WellSky side holds resource data (https://register.211.org/Home/WellSky): "WellSky has recently enhanced their 'Community Services Provider API' feature." "The API generally aligns to the Open Referral Human Services Data and API design and specification." "There is an annual cost charged by WellSky for the API."

**211 National Data Platform (NDP)**, run by United Way Worldwide (footer "© All rights reserved. United Way Worldwide", https://register.211.org/Home/IntegrationsOverview):

- "Data is not created or directly managed in NDP." 211s keep their directories in their own systems (such as iCarol) and export to the NDP (https://register.211.org/Home/IntegrationsOverview).
- Data reaches "authorized users through application program interfaces (APIs)". To give a partner access, a 211 completes the API Request Form, which "provides UWW with the appropriate documentation and initiates the process of creating an API product and subscribing the recipient to the product". "211s retain ownership of any data they originate or independently maintain." "There is no cost to share your data to the platform or for a 211 to use the NDP for internal use." For revenue-generating use, "United Way Worldwide charges a fee of 5% of the data valuation within the contract." (https://register.211.org/Home/FAQs)
- The developer portal offers sign-up and "free trial products" (https://apiportal.211.org/get-started-overview). It doesn't state the data format or who approves access to a particular 211's data.
- **Nevada 211's status:** its own FY26 annual report lists "Continued engagement with the 211 National Data Platform, positioning Nevada 211 for future participation in national database initiatives that may offer valuable partnership and funding opportunities." (https://www.nevada211.org/wp-content/uploads/2026/07/FY26-Nevada-211-Executive-Summary.pdf). **Inference:** as of the end of FY26 (June 2026), Nevada 211 was not contributing resource data to the NDP. I found no published list of participating 211s to confirm this.

**Open Referral / HSDS.** Open Referral says its purpose is to "develop data standards and open source tools that make it easier to share, find and use information" about health, human and social services (https://openreferral.org/). The HSDS docs cover "HSDS' data model, API reference, and HSDS Profiles" (https://docs.openreferral.org/en/latest/). Neither page lists Nevada 211 or iCarol as adopters. Only WellSky's Provider API is described, by 211.org, as aligned with HSDS (above). **Inference:** the iCarol record template uses HSDS-like names (`physical_address`, `postal_address`, `opens_at`/`closes_at`/`weekday`, `service_at_location_id`). That suggests the data could map onto HSDS fairly directly, but I found no source that confirms iCarol exports HSDS.

## 3. Data structure on the site

**Category pages are static WordPress pages with no listings in the HTML.** For example, https://www.nevada211.org/children-services/ is a hand-written list of subcategories, such as "Camps", "Childcare Centers and Providers", "Diapers", "Head Start and Preschool Programs", "Summer Meal Programs" and "WIC", plus suggested links. The /find-local-services/ page is also hand-written SEO content ("Food Banks in Las Vegas", "Rental Assistance in Henderson", and so on) (https://www.nevada211.org/find-local-services/).

**Listings are rendered in the browser with JavaScript.** The server-rendered HTML of a leaf page such as https://www.nevada211.org/children-services/camps/ contains only "Loading resources...", the filters (zip code, one of the 17 counties and city, keyword, English or Spanish) and "Ready to search". Embedded configuration sets the search:

```js
var icarolAjax = {"ajaxurl":"https://www.nevada211.org/wp-admin/admin-ajax.php","nonce":"18c2d9102b","action":"icarol_search", ...};
var icarolParams = {"templatecode":"PL-6400.1500","searchhint":"*","taxonomy":"","county":"","city":"","current_id":2746};
```

`PL-6400.1500` is a taxonomy code; my inference is that it is the 211 HSIS (AIRS) taxonomy code for camps. The plugin sends a POST with `term`, `resourceType: 'Program'`, `limit: 1000`, `page`, `county`, `city`, `postalCode`, `lang` and `templateCode` or `taxonomyCode` (icarol-frontend.js, lines 324–350). The nonce is per page, which ties requests to the page that issued it.

**Fields shown in the results list** (from icarol-frontend.js): program name, agency name, description or excerpt, address (`line1`, `city`, `stateProvince`, `zipPostalCode`, `lat`/`long`), website URL, distance, and a link to the full record on prd.icarol.com. Results are also plotted on a map.

**Fields on the full record** (from the template at https://prd.icarol.com/resourceview.html, an AngularJS 1.x app):

- Structured: agency and program name and ID, `alternate_name`, physical, postal and other addresses, phones (name, number, type, description), contacts (name, title, phone, email), regular schedule (`weekday`, `opens_at`, `closes_at`), URL, email, languages (as a list), `last_verification_on_string`, `updated_on_string`, coverage area, legal and tax status, and custom fields.
- Free text, inserted as HTML: `description`, `eligibility_description`, `feeStructure.fee`, `schedule_text`, `application_process`, `required_document.document`, `language_offered_description`, `accessibility_for_disabilities`, `bus_service_access`, `wait_time`, and `service_capacity_description`.
- **No dedicated age field** appears in the template. **Inference:** ages, which matter most for Kids Do Vegas, would be inside the free-text eligibility description. I didn't view a live record, so I can't say how consistently ages are written there.

**What I didn't do:** I didn't call the AJAX search endpoint or load a live record, so I haven't seen actual result data. Calling the internal endpoint directly is the kind of automated access in question, and the attempt was blocked by my own permission settings, so I stopped there. Everything above comes from the page HTML, the plugin's public JavaScript, and the iCarol record template.

## 4. Operator, funders, and contacts

**Operator.** "Nevada 211, a program of the Department of Human Services (DHS) and administered by United Way of the Midlands" (https://www.nevada211.org/about-2-1-1/). The FAQ adds: "These call specialists are employed by United Way of the Midlands' 211, who was selected by the Nevada Department of Human Services to administer Nevada 211." (https://www.nevada211.org/faq/)

**The change of operator.** "Money Management International's (MMI) final day providing Nevada 211 services was June 30, 2026." "Following a competitive selection process, the Nevada Aging and Disability Services Division (ADSD) awarded the Nevada 211 grant to United Way of the Midlands, which has assumed responsibility for Nevada 211 service delivery as of July 1, 2026." The report credits UWM with "familiarity with Nevada 211's resource directory platform". (FY26 Executive Summary, https://www.nevada211.org/wp-content/uploads/2026/07/FY26-Nevada-211-Executive-Summary.pdf)

**Funder and legal basis.** Nevada 211 is a state grant awarded by ADSD (FY26 report, above). The FAQ says "NRS 232.359 requires the Nevada Department of Health and Human Services (DHHS) to maintain a 2-1-1 system" (https://www.nevada211.org/faq/). The ADSD 2-1-1 page, "Last updated 04/21/2026", also cites "Nevada Revised Statute 232.359" (https://adsd.nv.gov/Programs/2-1-1/2-1-1/). That page is partly stale: it still describes a 2015 contract with Financial Guidance Center.

**Published contacts.** None is labelled "data partnerships". These are the closest:

- **Nevada 211 contact form**, which "welcome[s] your questions and feedback on our resource directory" (https://www.nevada211.org/contact/). This is the general route to the operator.
- **communitystrong@uwmidlands.org**, which is published in the privacy policy for privacy questions (https://www.nevada211.org/privacy-policy/). It is the only operator email on the site. **Inference:** it is a UWM address, so a data request sent there would probably reach the right organization, but it isn't advertised for this purpose.
- **Nevada 211 Director**, through the media form on the FAQ: "Media inquiries can be directed to the Nevada 211 Director by completing the form below." (https://www.nevada211.org/faq/). This is for media only.
- **State side:** Jennifer White, Statewide 211 Coordinator, jwhite@adsd.nv.gov (https://adsd.nv.gov/Programs/2-1-1/2-1-1/, last updated 04/21/2026). Because the state funds the grant and the operator just changed, the state coordinator is a reasonable second contact, or a person to copy (inference).
- Background on UWM: it runs other 211s (the FY26 report cites "extensive experience operating multiple 211 systems" and "Inform USA accreditation"). UWM's site describes partnerships between the Nebraska 211 Helpline and Unite Us and CyncHealth (https://unitedwaymidlands.org/strengthening-community-connections-the-partnership-between-the-nebraska-211-helpline-unite-us-and-cynchealth/). So it has done data partnerships before, though I found none involving bulk directory data.

**Suggested ask, for issue #6 (inference):** ask for a read-only iCarol Resource API key, or a scheduled iCarol CSV export, limited to Clark County and child and family taxonomy codes. Include permission to republish with attribution and a link back. Or ask whether Nevada 211 plans to join the 211 NDP, which would let access be granted through United Way Worldwide's API products.

## Open questions

- Does nevada211.org have a terms of use page that isn't linked or at a common URL? The sitemap redirects to the homepage, so pages couldn't be listed.
- What does iCarol's own Resource API documentation say about key scopes, rate limits, output format and licensing? The support article returned 403.
- Do iCarol's or WellSky's customer agreements limit what a 211 may share with third parties? These are not public.
- Is Nevada 211 contributing data to the 211 NDP now, after the switch to UWM? The FY26 report covers through June 2026 and implies not yet. There is no public list of participants.
- How are ages written in practice? Is there an age-range custom field in Nevada's iCarol records that the public template doesn't show? This needs a look at real records or a sample export from Nevada 211.
- How many Clark County records fall under child and family taxonomy codes? This would show whether a partnership is worth it, and needs a live search or the operator's help.
- Who at UWM owns Nevada 211's resource database (a resource or database manager)? No name or role-specific contact is published.
- When does the ADSD 2-1-1 page get corrected for the new operator, and does the coordinator contact still hold?

## Sources

All accessed 2026-12-02.

- Nevada 211 homepage: https://www.nevada211.org/
- Nevada 211 robots.txt: https://www.nevada211.org/robots.txt
- Nevada 211 Privacy Policy: https://www.nevada211.org/privacy-policy/
- Nevada 211 About 211: https://www.nevada211.org/about-2-1-1/
- Nevada 211 FAQ: https://www.nevada211.org/faq/
- Nevada 211 Contact: https://www.nevada211.org/contact/
- Nevada 211 App and Website Support: https://www.nevada211.org/app-website-support/
- Nevada 211 Agency and Services Information: https://www.nevada211.org/agency-and-services-information/
- Nevada 211 Find Local Services: https://www.nevada211.org/find-local-services/
- Nevada 211 Children's Services: https://www.nevada211.org/children-services/
- Nevada 211 Camps (example leaf search page): https://www.nevada211.org/children-services/camps/
- Nevada 211 iCarol plugin JavaScript: https://www.nevada211.org/wp-content/plugins/icarol-resources/public/js/icarol-frontend.js?ver=3.2.0-v14-final
- Nevada 211 Inclusion/Exclusion Policy (PDF): https://www.nevada211.org/wp-content/uploads/2026/07/Nevada-211-Inclusion_-Exclusion-Policy-1.2026.pdf
- Nevada 211 FY26 Annual Report Executive Summary (PDF): https://www.nevada211.org/wp-content/uploads/2026/07/FY26-Nevada-211-Executive-Summary.pdf
- iCarol public landing for Nevada 211 (org 89125): https://prd.icarol.com/landing.html?token=b80fef46-c078-40b8-93eb-bd5957603940&cssMode=Publish&orgNum=89125&db=89125&culture=en
- iCarol resource view template: https://prd.icarol.com/resourceview.html
- iCarol Resource API article (returned 403): https://na1support.icarol.com/portal/en/kb/articles/resource-api-30-4-2025-3
- 211 NDP, Connect iCarol data: https://register.211.org/Home/ICarol
- 211 NDP, Connect WellSky data: https://register.211.org/Home/WellSky
- 211 NDP, Data Systems Integration overview: https://register.211.org/Home/IntegrationsOverview
- 211 NDP FAQs: https://register.211.org/Home/FAQs
- 211 NDP API portal, Get Started: https://apiportal.211.org/get-started-overview
- Open Referral: https://openreferral.org/
- Open Referral HSDS docs: https://docs.openreferral.org/en/latest/
- Nevada ADSD 2-1-1 program page: https://adsd.nv.gov/Programs/2-1-1/2-1-1/
- United Way of the Midlands, Nebraska 211 partnership post: https://unitedwaymidlands.org/strengthening-community-connections-the-partnership-between-the-nebraska-211-helpline-unite-us-and-cynchealth/
