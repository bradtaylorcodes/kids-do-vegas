# Kids Do Vegas: Product Requirements (v1)

| | |
|---|---|
| **Status** | Draft |
| **Last updated** | 2026-12-28 |
| **Related** | [Issues](https://github.com/bradtaylorcodes/kids-do-vegas/issues) · [Glossary](../GLOSSARY.md) · [ADR 0001: Next.js + Payload](./adr/0001-nextjs-and-payload.md) · [ADR 0003: Previews instead of staging](./adr/0003-preview-deployments-instead-of-staging.md) |

Capitalised terms (Place, Service, Area, and so on) are defined in the [Glossary](../GLOSSARY.md).

v1 is a minimum viable product: the smallest useful directory and Events listing, in English and Spanish, that we can launch and then improve. The full calendar follows launch (§12).

---

## 1. Problem

Parents in the Las Vegas Valley have no single place to find things to do and use with their kids. The information is scattered across:

- two library systems' calendars
- four city or county parks departments, each on a different registration system
- nonprofit websites (food assistance, health services)
- museum websites
- Facebook, Instagram, and TikTok posts

Answering "what can we do this Saturday with a 4-year-old, for free, near Henderson?" means checking half a dozen sites. Ongoing help, like where to get free groceries or which dentists see kids, is even harder to find.

## 2. Goals

1. **One place to look.** Parents find Listings across the whole Las Vegas Valley without visiting each provider's site.
2. **Answer "what can we do this weekend?"** The calendar is filtered by age, cost, and Area, and highlights Special Events over routine ones.
3. **Information people can trust.** Listings show when a person last checked them, or when they were checked against their source, and parents can report errors.
4. **Easy for one person to run.** A single editor can keep the site accurate with a few hours a week, because Collectors handle high-volume Event Sources automatically.
5. **Found through search.** Pages are crawlable and fast, so parents arrive from Google.
6. **Reach Spanish-speaking families.** Every page is available in Spanish as well as English.

## 3. Non-goals (v1)

Items that may come later are tracked as [GitHub Issues](https://github.com/bradtaylorcodes/kids-do-vegas/issues).

- Programs (registration-based classes and camps)
- Member accounts, Child Profiles, Favorites, Reminders, and the "My kids' ages" filter (see [ADR 0002](./adr/0002-adult-only-accounts-minimal-child-data.md) for when they're built)
- Organization pages
- The Needs Verification view
- Editor review of Spanish translations
- Quick Add
- Collectors beyond the two library Sources
- Submissions from Organizations or the public
- Maps, map-based browsing, or distance search
- Indoor/Outdoor filtering
- Alerts about new matching Events
- Collecting from social media, Eventbrite search, Nevada 211, or findhelp.org. Their terms, technical limits, or unstructured content rule them out. For Nevada 211 it's technical limits: results are rendered by JavaScript from internal vendor endpoints, and robots.txt asks for a 10-minute crawl delay. Its published terms say nothing on the subject ([research](research/nevada-211.md)). Social media Events are entered by hand (later through Quick Add), and Nevada 211 is pursued as a data partnership instead. Not planned.
- Ads, sponsorships, or any other way of making money. The site's value depends on trust and neutrality. Not planned unless running costs become a problem.
- Booking or registering on the site (we link out)

## 4. Users

| User | Description | Primary need |
|---|---|---|
| **Parent / caregiver** | Lives anywhere in the Las Vegas Valley, usually on a phone, often arriving from Google, in English or Spanish | Quickly find age-appropriate, affordable things nearby, for this weekend or for an ongoing need |
| **Editor** | The site owner; the only admin user in v1 | Add and maintain Listings efficiently, keep data fresh, and handle Problem Reports |

---

## 5. User stories

### Parent

1. As a parent, I want to see upcoming **Special Events** this weekend, so I can plan an outing.
2. As a parent, I want to filter Listings by **Age Group**, so I only see things that suit my kids.
3. As a parent, I want to filter by **Free**, so I can find things that fit my budget.
4. As a parent, I want to filter by **Area**, so I see things near me.
5. As a parent, I want to browse **Family Resources by Category** (for example Family Assistance or Healthcare), so I can find ongoing help.
6. As a parent, I want to see **Regulars** (storytime, open swim) separately, so I know the weekly options without them burying special events.
7. As a parent, I want to **search** by keyword, so I can find something specific without browsing.
8. As a parent, I want a **Directions** link for each Location, so I can get there from my phone.
9. As a parent, I want to see when a Listing was **Last Verified** by a person or **checked against its source**, so I know whether to trust it.
10. As a parent, I want to **report a problem** with a Listing (closed, wrong time, wrong price), so others aren't misled.
11. As a parent, I want to reach an Event's **registration or info page** at the provider, so I can sign up.
12. As a parent, I want to read the site in **Spanish**.

### Editor

13. As the editor, I want to create and edit Places, Services, Events, Organizations, and Locations through forms, so I don't touch the database.
14. As the editor, I want to save a Listing as a **draft** before publishing it.
15. As the editor, I want a **Problem Report inbox** where I can open the Listing and mark the report resolved, and an **email** when a new report arrives.
16. As the editor, I want to see each **Collector's last run, counts, and errors**, so I know if the calendar has gone stale.
17. As the editor, I want to **override** a collected Event's Special/Regular classification, or hide it, and have the override survive the next Collector run.
18. As the editor, I want **revision history** on Listings, so I can undo mistakes.
19. As the editor, I want every Listing **translated into Spanish automatically** when I publish it, and to be able to edit the translation, so Spanish doesn't add to my workload.
20. As the editor, I want **analytics** showing visits, popular pages, and referrers, so I know what parents look for.

---

## 6. Functional requirements

Priorities: **P0** = required for launch, **P1** = should have for launch, **P2** = nice to have. **M5** = built after launch, with the full calendar (§12).

### 6.1 Public site

| ID | Requirement | Priority |
|---|---|---|
| PUB-1 | **Home page** offers Things to Do search, links to Categories and Areas, and up to three Special Events this week. Filters live on the results pages. | P0 |
| PUB-2 | The **Events page** lists upcoming Events by date and keeps Special Events apart from Regular ones, so storytimes don't bury them. Parents can filter by day, this weekend or this week, and by **Age Group** (several allowed), **Area** and Free. An Event that lasts several days matches every day it runs, but one that ends at midnight doesn't match the next day. | P0 |
| PUB-3 | The **calendar** has a **Regulars** tab or toggle showing routine Events, grouped by title and Location into one card with its schedule summarised (e.g. "Tue & Thu 10am"). Editors can describe routine Service schedules in text. In v1 the Collector supplies Regular Events. | M5 |
| PUB-4 | The calendar opens on Special Events in the next 14 days, and filters by any date range, **Age Group** (several allowed), **Cost Tier**, and **Area** (several allowed). Filters are reflected in the URL so they can be shared and indexed. Valley-wide Events match every Area filter. | M5 |
| PUB-5 | **Things to Do** and **Family Resources** each support Category-first browsing, contextual filters, Area, age and Cost Tier. Valley-wide Listings match every Area. See §6.1.1. | P0 |
| PUB-6 | A **Place or Service detail page** shows the name, description, Categories, applicable Amenities and seasons, Organization, Locations (with Directions links), schedule text, Age Range, Cost Tier and Price Note, website and phone, Last Verified date, Checked Date (Researched Listings), and upcoming Events at its Locations. | P0 |
| PUB-7 | An **Event detail page** shows the title, Categories, date and time, Location (with Directions), Age Range, Cost Tier and Price Note, Organization, description, and a link to the Source or registration page. Past Events say clearly that they have ended. | P0 |
| PUB-8 | An **Area page** lists the Places, Services and upcoming Events in that Area. These pages are a main way in from search ("kids activities Henderson"). | P1 |
| PUB-9 | Every Listing has a **Report a problem** form: a reason (Closed / Wrong time / Wrong price / Other), a free-text field, and an optional email. Submissions create a Problem Report. | P0 |
| PUB-10 | **Keyword search** stays within the selected Directory and combines with filters. Match published Listings in the current language by title, description, Organization, Category, Amenity and Attribute. Exclude past Events. | P0 |
| PUB-11 | An **About** page covering what the site is, how Listings are sourced, and how to contact the editor. | P1 |

#### 6.1.1 Finding something to do or getting support

Use [prototype A](https://github.com/bradtaylorcodes/kids-do-vegas/tree/prototype/76-browse-options/docs/prototypes/browse) as the starting point. The home page searches Things to Do. Family Resources has its own search on a separate page. Both offer text search alongside two levels of Categories. A parent Category includes its children. Show each matching Listing once. Show filters relevant to the Category, such as splash pads for parks. Editors manage Categories and their placement in the CMS.

- **This week.** Show Special Events that have not ended and start today or within the next six Las Vegas calendar days. Pick the earliest Event on each of the first three available dates, then fill any empty slots with the earliest remaining Events. Show the picks in chronological order with the Location or a Valley-wide label. Hide the section when no Specials qualify. Regular Events remain available on the Events page.
- **Age.** An Age Group matches when the ranges overlap. With multiple selections, offer both “all” and “any”. Default to all in Things to Do and any in Family Resources. For Preschool and Elementary, a class for ages 8–12 matches only “any”.
- **Outings by date.** Highlight Special Events, distinguish routine scheduled Events and include in-season destinations under “Places to explore”. A splash pad filter returns its park only when both are in season on the selected date. Outside splash pad season, the park can still match other searches. Display hours as information. Avoid “Open now” and promises that a Place is open that day.
- **Planning.** The Calendar should let parents toggle Events and Important Dates independently. Surface approaching deadlines on the home page under “Don’t miss out”. A registration deadline is distinct from the class date. Important Dates have no assigned launch milestone. School calendars and CCSD integration are out of scope.

### 6.2 Spanish

| ID | Requirement | Priority |
|---|---|---|
| ES-1 | Every public page is available in **English and Spanish**, with a language switch on every page. Each language has its own URL so both can be found through search: English at the root, Spanish under `/es` with translated path segments (`/es/recursos`, `/es/eventos`). Listing, Area, and Category slugs are shared by both languages. | P0 |
| ES-2 | Every Listing, whatever its Source, is **translated into Spanish automatically** when it's published, with no review step. Spanish pages show an "Automatically translated" note. A Listing whose Translation Status is Edited is never re-translated automatically. Until a Listing is translated, its Spanish page shows the English text with a "Not yet translated" note. | P0 |
| ES-3 | The editor can edit any Listing's Spanish translation in the admin, which sets its Translation Status to Edited. | P0 |
| ES-4 | Site text (navigation, filters, forms, emails) is translated by hand. | P0 |

Spanish is the only second language. v1 does no extra work to support more languages.

### 6.3 Admin (Payload)

| ID | Requirement | Priority |
|---|---|---|
| ADM-1 | Create, edit, list, and delete Places, Services, Events, Organizations, Locations, Areas, and Categories. | P0 |
| ADM-2 | Searchable pickers for linked records (Organization, Location, Area, Category). | P0 |
| ADM-3 | **Drafts** and **publish** for Places, Services and Events. | P0 |
| ADM-4 | **Revision history** for Places, Services and Events. | P1 |
| ADM-5 | **Problem Report inbox**: a list of open reports, each linked to its Listing, with a status (Open / Resolved / Dismissed). | P0 |
| ADM-6 | The editor gets an **email for each new Problem Report**. | P0 |
| ADM-7 | **Collector status** view: for each Collector, the last run time, its result, and counts of Events created, updated, and removed, plus recent errors. | P0 |
| ADM-8 | Collected Events can be **overridden** (Special/Regular, hidden), and the Collector does not undo overrides. | P0 |
| ADM-9 | Admin login is limited to the editor's account. | P0 |
| ADM-10 | Publishing or editing a Listing refreshes its public page right away. | P0 |

### 6.4 Analytics

| ID | Requirement | Priority |
|---|---|---|
| ANA-1 | **PostHog** (US cloud) records page views and referrers only. It runs in cookieless mode with in-memory persistence, so no cookie banner is needed. Requests go through an `/ingest` path on the site's own domain so ad blockers don't drop them. | P0 |
| ANA-2 | Analytics records no personal data and no session recordings. Autocapture is off. | P0 |

### 6.5 Library Collector

The first Collector covers the **Las Vegas–Clark County Library District** and **Henderson Libraries**. Both run Communico and expose the same JSON calendar endpoint.

| ID | Requirement | Priority |
|---|---|---|
| COL-1 | Runs **daily** as a Payload scheduled job, fetching the next **60 days** of Events from both library Sources. | P0 |
| COL-2 | Imports only Events whose audience falls within ages 0–18 (Communico age categories from Babies through Teens, plus mixed/family audiences). Adult-only Events are never stored. | P0 |
| COL-3 | Maps Communico age categories to a numeric **Age Range** using a table maintained in code. | P0 |
| COL-4 | Stores **each occurrence as its own Event** (no grouping into Recurring Events). Events are matched to existing records by Source plus the Source's event ID, so repeated runs update rather than duplicate. | P0 |
| COL-5 | Maps each library branch to a **Location** (created once and linked to the library's Organization and Place) and sets Cost Tier to Free. | P0 |
| COL-6 | Classifies each Event as **Special** or **Regular** using simple rules (how often the same title occurs at the same branch, plus keywords such as "storytime"). Editor overrides always win. | P0 |
| COL-7 | Events that disappear from the feed or are marked cancelled are **unpublished**, not deleted. | P0 |
| COL-8 | Records each run's outcome for the Collector status view (ADM-7). A failure for one Source doesn't stop the other. | P0 |
| COL-9 | Makes polite requests: identifies itself in the User-Agent, runs off-peak, and limits its request rate. | P0 |

---

## 7. Data model

This is the target model from [ADR 0005](adr/0005-listings-and-directories.md). The current Resource collection predates the Place and Service distinction. These concepts do not prescribe separate Payload collections. Programs remain post-v1. Listings share these fields.

| Field | Notes |
|---|---|
| Title, description | Translatable |
| Slug | Shared by both languages. Events add their date (`baby-storytime-2026-12-03`), with a numeric suffix for duplicates on the same day |
| Categories | Multiple allowed, including on Events. Inherit the union of their Directories unless an Editor explicitly overrides placement. Clearing the override restores inheritance. |
| Attributes | Filterable characteristics relevant to the Categories |
| Age Range (min, max) | One recommended range from birth through age 18. Enter months or years, store months. Support All Ages. Describe strict participation rules in prose. |
| Cost Tier | Free / Paid; required |
| Price Note | Optional, translatable |
| Organization | Optional link |
| Source | Hand-entered; or the Collector name + the Source's ID + the Source URL; or Researched, with its batch, Source URL and Checked Date |
| Evidence | Researched Listings only: each fact's source URL, quote and date read, or the rule that filled it in. Visible only to the editor |
| Checked Date | Researched Listings only: when the sources were read, and whether they were the official website or city data. Shown to visitors |
| Published / draft | |
| Last Verified | Hand-entered and Researched Listings. Defaults to the creation date when hand-entered, and to none when Researched; the editor updates it with a "Mark verified today" action, not by saving |
| Translation Status | Not translated / Automatic / Edited |

The **type-specific fields**:

| Type | Fields |
|---|---|
| **Place** | Destination, Location, Amenities, optional season, informational hours, website, phone |
| **Service** | Locations (zero or more, Valley-wide if none), translatable schedule, website, phone |
| **Amenity** | Searchable feature of a Place with an optional season specific to that Place |
| **Important Date** | Action and date, optionally linked to a Listing or Organization. May stand alone. Delivery milestone open. |
| **Event** | Start and end date/time (America/Los_Angeles), Location (0..1; none means Valley-wide), Special or Regular, registration/info URL, editor override flags |
| **Organization** | Name, website, phone, description (translatable) |
| **Location** | Name, street address, Area (required), Directions URL derived from the address |
| **Area** | Name, slug. Not translated. Launch set: Downtown/Central, Henderson (including Green Valley), Summerlin, Northwest, North Las Vegas, Southwest/Enterprise, East, Boulder City, Day Trips |
| **Category** | Translatable name and description, slug, optional parent (two levels total), one or both Directories, relevant filters |
| **Problem Report** | Listing, reason, message, optional email, status, created date |
| **Editor** | The single admin account. Has a role so Members can be added later without changing access rules |

Collector run records (for ADM-7) are defined in M3 with the Collector.

---

## 8. Non-functional requirements

| Area | Requirement |
|---|---|
| **Search engines** | Every Listing, Category, and Area page is rendered on the server in both languages, with a unique title and meta description, and has schema.org structured data (`Event` for Events, `Place`/`LocalBusiness` for Places, and appropriate markup for Services). English and Spanish pages point to each other (`hreflang`). A sitemap includes all published Listings in both languages. Filtered calendar views use canonical URLs. |
| **Performance** | Core Web Vitals in the "good" range on mobile. Listing and Area pages are cached and refreshed on publish. Calendar pages are rendered per request or cached for 5 minutes or less. |
| **Mobile and accessibility** | Designed for phones first. Meets WCAG 2.2 AA. |
| **Privacy** | No visitor accounts in v1. Analytics is cookieless and records no personal data. A Problem Report's email is optional and visible only to the editor. |
| **Email** | Resend sends Problem Report notifications to the editor. No other email in v1. |
| **Time zone** | Everything is stored and shown in America/Los_Angeles. |
| **Portability** | See [ADR 0001](./adr/0001-nextjs-and-payload.md): standard Postgres, S3-compatible storage if uploads are ever added, a Dockerfile, and no host-specific services. |
| **Environments** | No staging; each pull request gets a preview deployment with its own Neon database branch. See [ADR 0003](./adr/0003-preview-deployments-instead-of-staging.md). |
| **Hosting** | Vercel Pro and Neon Postgres (through the Vercel marketplace). v1 has no uploaded files; Cloudflare R2 is the choice if images are added. Target cost: $40/month or less, including email, analytics, and translation. |
| **Backups** | Daily Postgres backups, kept for at least 7 days. |

## 9. Stack

One Next.js app with Payload CMS v3 inside it (TypeScript, Postgres). See [ADR 0001](./adr/0001-nextjs-and-payload.md).

- **Hosting**: Vercel (Pro plan), with Neon Postgres. No uploaded files in v1 (Cloudflare R2 if that changes). No Vercel storage products, per [ADR 0001](./adr/0001-nextjs-and-payload.md).
- **Collectors**: TypeScript Payload jobs. Vercel Cron triggers Payload's job runner on a schedule.
- **Search**: The current implementation matches in memory. Postgres full-text search remains an option for English and Spanish as the directory grows.
- **Translation**: Claude Haiku 5.5, chosen over Claude Sonnet 5.5 on 2026-12-22 from a [side-by-side comparison](./research/translation-model-comparison.md) (Haiku is Version A). `TRANSLATION_MODEL` changes it.
- **Email**: Resend.
- **Analytics**: PostHog, cookieless, proxied through the site's domain.
- **Site text**: `next-intl` with English and Spanish message files in the repo.
- **Tooling**: pnpm, ESLint, Prettier, Vitest, Playwright (tests plus Playwright MCP for agents), GitHub Actions. `pnpm verify` runs typecheck, lint, unit tests, and end-to-end tests.
- **Seed data**: a reference seed (launch Areas, Categories and Amenities) runs in every environment and is safe to re-run; a sample seed of Places, Services and Events in both languages runs only in local development and CI.
- **Rendering**: Place, Service and Area pages are cached and refreshed when an edit is published. The calendar and Event pages are rendered per request (or cached for a few minutes).

---

## 10. Launch criteria

- [ ] At least **5 published Places and Services in every launch Category**: Parks & Playgrounds, Libraries, Museums & Attractions, Indoor Play, Sports & Swim, Music & Arts, Healthcare, Family Assistance, Childcare and Education.
- [ ] At least **5 published Places and Services in every Area**, including Day Trips. A Listing counts towards its Categories and its Areas; a Valley-wide one counts only towards its Categories.
- [ ] The library Collector has run successfully for **7 days in a row**, and the Events page shows at least 2 weeks of Events.
- [ ] Every published Listing has a **Spanish translation**.
- [ ] Each Directory returns scoped search results in both languages.
- [ ] PostHog is recording visits.
- [ ] All P0 requirements are done.
- [ ] `kidsdovegas.com` is pointed at production, with HTTPS, and no longer marked `noindex`. (Registered in M1.)
- [ ] The sitemap is submitted to Google Search Console.

## 11. Success measures

Measured from PostHog, the admin data, and Google Search Console:

| Measure | Target (3 months after launch) |
|---|---|
| Published Places and Services | 150+ |
| Collector success rate | ≥ 95% of daily runs |
| Problem Reports resolved within 7 days | ≥ 90% |
| Monthly visitors | Growing month over month |
| Share of visits in Spanish | Tracked; no target yet |

---

## 12. Milestones

| # | Milestone | Contents |
|---|---|---|
| M1 | **Foundation** | Next.js + Payload project, Neon Postgres with preview branches, Dockerfile, Vercel deploy and cron, domain registration, PostHog, Resend, the admin collections for the data model in §7, English/Spanish routing, hand-translated site text, reference and sample seeds, and agent tooling (Playwright, Playwright MCP, `pnpm verify`, CI). **Done when** production runs on `kidsdovegas.com` (marked `noindex`), the Editor can create every collection, an empty public page renders in both languages, PostHog has recorded a page view, Resend has delivered a test email, and the cron has run a no-op job. |
| M2 | **Public directories** | Things to Do and Family Resources, scoped search, this week’s Events on the home page, detail pages, Category and Area pages, About page, Report a problem form with editor email, structured data, sitemap, automatic Spanish translation on publish |
| M3 | **Library Collector** | The Communico Collector for both library Sources, Special/Regular classification, Collector status view, automatic translation of collected Events, Special Events kept apart from Regular ones on the Events page (PUB-2), finished Event detail pages (PUB-7) |
| M4 | **Content and launch** | Runs alongside M3. Fill the directories with Researched Listings, plus hand-entered ones ([#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96)): public parks first, then healthcare and family assistance, then museums and indoor play, then the remaining Categories. Check the launch criteria, remove `noindex`, go live |
| M5 | **Full calendar** | After launch. The Regulars view (PUB-3), full calendar filters (PUB-4), Events in the sitemap |

Listings also need rechecking after launch. Automatic rechecks (Stage 3 of [#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96)) and the Needs Verification view ([#1](https://github.com/bradtaylorcodes/kids-do-vegas/issues/1)) must ship before the first published Listings are 6 months old, around the end of June 2027, whether or not M5 is finished.

## 13. After v1

Tracked as [GitHub Issues](https://github.com/bradtaylorcodes/kids-do-vegas/issues). Planned work is labelled `enhancement` and states its priority in the body; unvetted ideas also carry `needs-triage`.

## 14. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| The library's Communico endpoint is undocumented and could change or be blocked | Medium | High (the calendar goes stale) | The Collector status view shows failures; keep the Collector isolated so it's easy to fix; ask the library district about official access |
| Library Regulars swamp the calendar | High | Medium | The Special/Regular split on the Events page at launch, classification rules, and editor overrides; the Regulars view (M5) groups them |
| Hand-entered Listings go stale | High | Medium | The Last Verified date shown to visitors and Problem Reports; the Needs Verification view ([#1](https://github.com/bradtaylorcodes/kids-do-vegas/issues/1)) is the first post-v1 priority |
| A Researched Listing is wrong, because only a sample of each batch is checked | Medium | Medium | Automatic checks on every fact, a second AI pass, the editor's check of every higher-risk Listing, and Problem Reports ([ADR 0006](./adr/0006-publish-researched-listings-from-a-sample.md)) |
| Payload v3 → v4 upgrade effort | High (v4 is in beta) | Medium | Stay on v3 stable; plan the upgrade once v4 is stable |
| Scope creeps back in before launch | Medium | Medium | v1 is an MVP; new ideas become GitHub Issues |
| Automatic Spanish translations are wrong, including on Healthcare or Family Assistance Listings | Medium | Medium | The "Automatically translated" note, Problem Reports, and the editor can fix any translation; a review queue is an Idea ([#14](https://github.com/bradtaylorcodes/kids-do-vegas/issues/14)) |
| Postgres full-text search isn't good enough | Low | Low | Watch search pages in PostHog; move to a dedicated search service if needed |
| Collecting more content is a lot of work for one person | Medium | High | AI-researched batches that the editor samples ([#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96)), and the library Collector for Events; Quick Add and partnerships are planned after v1 |
| A Collector run exceeds Vercel's function time limit | Medium | Medium | Run each library Source as its own job, and page through the feed in small batches |
| Problem Report form used for spam | Medium | Low | Rate limiting and a honeypot field; add a CAPTCHA only if needed |

## 15. Open questions

- How should Editors maintain bilingual synonyms, and when should search move to Postgres? See [#76](https://github.com/bradtaylorcodes/kids-do-vegas/issues/76).
- Which milestone should deliver Important Dates?

- Exact mapping from Communico's age categories to numeric Age Ranges (decided during M3, once real feed data is in hand).
- Whether to email the Las Vegas–Clark County Library District before launch to tell them about the Collector or ask for official access.
