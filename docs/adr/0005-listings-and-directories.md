# Classify Listings by what they are and where parents look for them

Accepted for [#76](https://github.com/bradtaylorcodes/kids-do-vegas/issues/76). The classification schema is implemented in #78. Directory search and filter work continues in #58. See the [Glossary](../../GLOSSARY.md) for terms and the [PRD](../PRD.md) for public behaviour.

## Context

The original Resource collection covers parks, dentists and tutoring. Each record has one Category. Events have none. A slug map decides which Directory shows a Category. A new Category can therefore land in the wrong Directory, and a library has to choose between outings and family support.

We chose category-first browsing (option A in the [prototype comparison](https://github.com/bradtaylorcodes/kids-do-vegas/tree/prototype/76-browse-options/docs/prototypes/browse)). They can start with a Category or type a query and refine results using relevant filters.

## Decisions

- **Listing kind.** A Place is a destination, a Service is help or an offering, an Event is something to attend and a Program is an enrolment with a defined run. An Organization can provide several of these. A Location identifies an address. A library branch is a Place, online tutoring is a Service and storytime is an Event. Each can be found independently.
- **Purpose.** Things to Do focuses on outings. Family Resources covers family needs, including private healthcare, childcare, tutoring and camps. Provider ownership does not determine placement. A Listing can appear in both searches without duplicating the record.
- **Classification.** Editors manage two levels of Categories. A parent includes results from its children. Each Category belongs to one or both Directories. All Listing kinds, including Events, can have multiple Categories. By default use the union of their Directory memberships. An explicit Listing override replaces that union until cleared. Show the override and allow the Editor to restore inheritance. Recompute inherited placement when Categories change.
- **Filters.** A Category describes what a Listing is, an Amenity describes what a Place has, and an Attribute describes a characteristic. A splash pad is a filter on parks. The matching result is the park. Category-specific filters keep playground features out of healthcare searches.
- **Availability.** A Place and each of its Amenities can have separate seasons. For a selected date the Place must be in season, and a requested Amenity must also be in season. A closed splash pad leaves a year-round park discoverable for other outings. Daily hours are informational. This avoids promising that a destination is open when only its season is known.
- **Calendar.** Special and Regular are editorial judgements about how often families get the opportunity. A monthly workshop can be Special. Important Dates represent actions such as registration opening or closing and may stand alone or link to a Listing or Organization. A deadline should never appear as an outing.
- **Age.** Keep one recommended range in months. Editors enter months or years. Parents filter by Age Group. A Listing matches each group its range overlaps. Parents planning an outing usually need a match for every child, while family support may be for one child. Both defaults are reversible.

## Implementation consequences

Keep Directory results unique when several Categories match. Refresh affected reads when classification changes, following [ADR 0004](0004-public-reads-and-tagged-caching.md).

Synonym management and search execution remain implementation decisions. Programs retain their existing post-v1 milestone. Important Dates can be delivered independently of Programs. No school calendar integration is planned here.

## Collection decisions for #78

Use one Listings collection with a required kind (Place, Service or Event). This gives Directory queries a single result set for filtering, sorting, counting and pagination. The cost is conditional fields and validation per kind. Special and Regular describe an Event's frequency separately. Detail URLs follow the Listing kind, independently of Directory placement. Places use `/places/[slug]`, Services use `/services/[slug]` and Events use `/events/[slug]` (Spanish equivalents under `/es/lugares`, `/es/servicios` and `/es/eventos`). Changing kind changes the URL. The Family Resources Directory keeps `/resources`. We retired the old Resource detail URLs before launch without redirects (#59).

Locations remain reusable addresses with an Area. A Place has one, a Service can have several and an Event has at most one. An imported Event can use a venue without creating a searchable Place. A Problem Report points to one Listing.

A shared Amenities collection owns translated names. Categories whitelist Amenities, including for their children. Each Place stores its own selection and an optional season per Amenity. A season has inclusive start and end month/day pairs, repeats annually and can span New Year. Empty means year-round. Daily hours are localized text. Category edits that would invalidate an Amenity on a published Place or its latest draft are rejected. When an Editor changes Listing kind in English and clears the old hours or schedule, the same save clears its automatic Spanish translation. Editors must clear manually edited translations themselves.

Store indexed effective Directory placement for search. Recompute it on Listing writes and Category membership changes, keeping published and draft content separate. The override is optional and clearing it restores inheritance. With two Directories there are three nonempty choices, including both.

Store inclusive whole months 0–227. A whole-year maximum includes the last month before the next birthday. The admin can enter either unit.

The initial deployment starts with an empty database. No legacy Resource conversion is required.

## Directory filtering for #58

Directory search and filters run in memory over the cached Directory reads, not in the database query. Each language's Places and Services are one cached read, and upcoming Events are another. Every save refreshes them by tag (ADR 0004), so a filter or page costs no query. SQL would make the filters harder, not faster, at this size. An Amenity's season must be checked on the same row as the Amenity. Keyword search folds accents and matches synonyms such as swimming and pool. Sorting by title follows each language's collation.

Revisit this when a cached read nears Next's 2 MB cache entry limit, roughly a few thousand Listings. Then move the filters into the query, with each filter combination cached on its own.

Several ages match "all" by default in Things to Do and "any" in Family Resources. Visitors can switch with the `match` parameter. Age Groups match the stored range in months by overlap. A page filtered only by Area is canonical to that Area’s page (#63). Page 2 and later keep their own canonical URL, with filters included.

## Category destinations for #62

Category tiles and links on Listing pages open a standalone Category across both Directories. Selecting a Category in a Directory filter keeps that Directory’s placement rules. A Directory filtered only by Category points its first page’s canonical URL to the Category.

A Category includes its children and defaults to matching all selected ages. The overview shows up to three Places, three Services and three upcoming Events in separate sections. Places and Services preview the most recently verified Listings first, using localized title order for ties and putting unverified Listings last. Their full tabs use localized title order. Events always use start time. Filters apply to every tab. Omit types absent from the Category, but retain a zero-count tab when filters remove all its matches.

## Area destinations for #63

Area links open a standalone Area page across both Directories, for the same reason as Categories. A Directory filtered only by Area points its first page’s canonical URL to the Area page.

An Area page lists the Places and Services with a Location there, then every Valley-wide one in its own section, then up to six Special Events there. Events cover 14 Las Vegas calendar days, today included, so the cached read has one window per day. The Age Group and Free filters apply to all three sections, and several ages match "all" by default. A Valley-wide Event has no Area, so it appears only on the Events page.
