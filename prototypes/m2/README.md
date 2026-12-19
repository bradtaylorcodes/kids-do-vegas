# Kids Do Vegas · Mojave prototypes (#54)

Open [index.html](index.html) directly. To serve the pages locally from the repository root, run `python3 -m http.server 8099 -d prototypes` and visit http://localhost:8099/m2/. Serve both folders so the shared illustrations, marks, fonts and photography in [mojave](../mojave/) are available.

These static, bilingual prototypes follow [DESIGN.md](../../DESIGN.md). They use real browser controls and hand-written sample listings in data.js. No app server, CDN or database is required.

- [Design system](design-system.html) displays the palette and computed contrast ratios, type, character art, categories, controls and listing cards. theme.js provides the palette and category mapping. m2.css and ui.js supply the working components.
- [Resources directory](directory.html) supports text search, combined age groups, area, category, free-only filtering and eight results per page. Valley-wide services remain available with an area selected.
- [Resource detail](resource.html) opens the five-branch library example. Try the links on the index for translation notes, a long Spanish title, a Valley-wide service and report states.

## Comparing layouts

Both resource pages open in layout B. The directory leads with illustrated categories so parents can see what they can search for.

Use the floating arrows or left and right keys outside text fields. The layout, language, filters and saved listing IDs travel in the URL. Switch between English and Spanish in the header.

| URL option | Directory | Resource detail |
| --- | --- | --- |
| ?variant=A | Canyon search and photo grid | Introduction and photo, followed by locations and visit facts |
| ?variant=B | Illustrated categories first | Large photo and sticky visit information |
| ?variant=C | Sidebar filters and compact list | Category banner and upcoming events first when available |

The home and events links lead to the separate English homepage study. Its in-memory saved list is independent. Sample photos are illustrative Unsplash images, identified by the image IDs in their filenames. Illustrations stand in for services without photos. The report form validates locally and never transmits input. Phone, website and directions links use the sample data and may open external apps or sites.
