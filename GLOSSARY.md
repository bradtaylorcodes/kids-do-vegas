# Kids Do Vegas

A guide for families with children aged 0–18 across the Las Vegas Valley. Things to Do is the primary experience. Family Resources helps families find support.

These terms describe the [agreed model](docs/adr/0005-listings-and-directories.md). Places, Services and Events share the Listings collection.

## Language

### Listings

**Listing**:
A Place, Service, Event or Program shown to visitors.
_Avoid_: Item, post, entry, Resource as a generic name

**Place**:
A physical destination families can visit, such as a park, library branch or dentist's office.

**Service**:
An offering families can use in person, online or at home, such as tutoring or grocery assistance. A routine distribution schedule alone does not make it an Event.

**Amenity**:
A searchable feature of a Place, such as a splash pad or restroom. Matching it returns the Place. A Place and its Amenities can each have their own seasonal availability.

**Attribute**:
A characteristic used to filter Listings, such as indoors or wheelchair accessible.

**Important Date**:
A date families may need to act on, such as a registration deadline. It can stand alone or relate to a Listing or Organization. The Calendar distinguishes these dates from Events families attend.

**Event**:
A dated occurrence a family would plan an outing around, either one-off or recurring (e.g. weekly storytime). Happens at one Location or is Valley-wide, and may be run by an Organization.
_Avoid_: Activity, happening

**Recurring Event**:
An Event defined by a repeating schedule that produces individual dated occurrences on the calendar. v1 has none: a routine offering entered by hand is a Service with a schedule, and collected Events are stored one occurrence at a time.
_Avoid_: Series, repeating event

**Special Event**:
An Event that offers a limited opportunity, such as an annual festival or monthly workshop. Editors can mark a repeating Event as Special. Events are Special unless marked Regular.
_Avoid_: Featured event, highlight

**Regular**:
An Event that happens routinely and frequently, such as storytime or open swim, shown apart from Special Events so it does not crowd them out.
_Avoid_: Routine event, weekly event, recurring event (a Regular need not be stored as a Recurring Event)

**Hidden**:
An Event the Editor has kept from visitors, even though it is published. A Collector never un-hides it.
_Avoid_: Suppressed, removed, unpublished

**Program**:
An offering with a defined run that requires registration, such as an 8-week swim class or a summer camp.
_Avoid_: Class, camp, course (these are kinds of Program, not separate concepts)

**Category**:
An Editor-managed classification in a two-level hierarchy, such as Health & Wellness → Pediatric Dentistry. A Listing can have several Categories. Each Category belongs to one or both Directories.

**Directory**:
One of two separate search and browse experiences. A Listing appears in all Directories assigned by its Categories unless an Editor overrides that placement.

**Things to Do**:
The primary Directory for outings, including destinations and scheduled activities. The home page searches this Directory.

**Family Resources**:
The Directory for health, education, development and family support, including private and nonprofit offerings. A Listing such as a summer camp can also appear in Things to Do.

### Cost

**Cost Tier**:
How much a Listing costs, as either Free or Paid. Free is a top-level filter.
_Avoid_: Price level, pricing

**Price Note**:
Short free text giving price details, such as "$5 per child, under 2 free".
_Avoid_: Price, fee

### Who and where

**Organization**:
The entity that operates Places or provides Services, Events or Programs, such as the library district, Three Square, or a swim school.
_Avoid_: Provider, vendor, host, nonprofit

**Location**:
A physical address within an Area where a Listing happens. A Service may have zero, one or many Locations; an Event has at most one.
_Avoid_: Place, venue, address

### Audience

**Age Range**:
The recommended minimum and maximum ages for a Listing, from birth through age 18. Enter months or years and store months. Participation restrictions go in the description.
_Avoid_: Ages, audience

**Age Group**:
A named band of ages used for filtering: Baby (0–1), Toddler (1–3), Preschool (3–5), Elementary (5–10), Tween (10–13), Teen (13–18). A Listing matches every Age Group its Age Range overlaps.
_Avoid_: Age bracket, level

**All Ages**:
A Listing whose Age Range covers 0–18.
_Avoid_: Family-friendly (as an age label)

### Editing

**Editor**:
The person who runs the site and maintains its Listings. Only the Editor can sign in to the admin.
_Avoid_: Admin, moderator, owner

**Translation Status**:
Where a Listing's Spanish text stands: Not translated, Automatic (machine-translated, shown with an "Automatically translated" note), or Edited (corrected by the Editor and never overwritten automatically).
_Avoid_: Spanish status, translation state

**Translation Note**:
The note a Spanish page shows with a Listing that is not Edited: "Not yet translated" over the English text of a Not translated Listing, or "Automatically translated" over an Automatic one. English pages never show it.
_Avoid_: Translation banner, translation warning

### Members

**Member**:
An adult visitor who has created an account. Anyone browsing without one is just a visitor.
_Avoid_: User, subscriber, customer

**Child Profile**:
One of a Member's children, recorded as a nickname plus birth month and year. Child Profiles set the Member's default Age Group filters.
_Avoid_: Kid, dependent, family member

**Favorite**:
A Listing a Member has marked to come back to.
_Avoid_: Save, bookmark, like

**Reminder**:
An email sent to a Member before a favorited Event or a Program's registration or start date.
_Avoid_: Notification, alert

**Alert**:
An email telling a Member about new Events that match their Child Profiles and Areas.
_Avoid_: Digest, notification, reminder

### Geography

**Las Vegas Valley**:
The service area: the City of Las Vegas, Henderson, North Las Vegas, Boulder City, and unincorporated Clark County (Summerlin, Enterprise, Spring Valley, etc.).
_Avoid_: Las Vegas (when meaning the whole region), Vegas

**Area**:
A named sub-region of the Las Vegas Valley used for browsing and filtering, such as Henderson, Summerlin, or Northwest. Day-trip destinations outside the valley belong to a dedicated "Day Trips" Area.
_Avoid_: Neighborhood, zone, region

**Valley-wide**:
A Listing with no Location, such as a hotline or an online Event. It matches every Area filter.
_Avoid_: Online, virtual, no area

### Data

**Source**:
Where a Listing's data came from: entered by hand, collected from a named feed (e.g. the library district calendar), Researched, created through Quick Add, or sent in as a Submission.
_Avoid_: Origin, provider

**Researched**:
A Listing drafted by AI from official websites or city data, with Evidence for each fact. It may be published after the Editor checks a sample of its batch ([ADR 0006](docs/adr/0006-publish-researched-listings-from-a-sample.md)).
_Avoid_: AI-generated, scraped, imported

**Evidence**:
Where each fact of a Researched Listing came from: a source's URL, quote and the date it was read, or the Editor's rule that filled it in. Only the Editor sees it.
_Avoid_: Citation, proof

**Checked Date**:
The date a Researched Listing's sources were read, shown to visitors as "Checked against the official website on…" or "against city data". It doesn't mean a person checked it.
_Avoid_: Last Verified, last checked, updated at

**Quick Add**:
Turning a pasted social media post or flyer screenshot into a draft Event with AI, for the editor to review and publish.
_Avoid_: Import, AI entry

**Submission**:
A Listing sent in by an Organization through a public form, held as a draft until the editor reviews it.
_Avoid_: Request, suggestion

**Collector**:
An automated job that pulls Listings from one external Source on a schedule and keeps them up to date. A Collector only keeps Listings whose Age Range falls within 0–18.
_Avoid_: Scraper, crawler, importer, sync

**Last Verified**:
The date a person last confirmed a Listing is still accurate. Shown to visitors. A hand-entered Listing starts with the day it was entered. A Researched one has none until the Editor marks it verified, and a collected one never has one.
_Avoid_: Updated at, freshness, Checked Date

**Needs Verification**:
A hand-entered Listing whose Last Verified date is more than 6 months old. It stays visible to visitors.
_Avoid_: Stale, expired, outdated

**Problem Report**:
A visitor's flag that a Listing is wrong or closed, sent to the editor for review.
_Avoid_: Complaint, feedback, flag
