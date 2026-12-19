# Kids Do Vegas · Mojave prototypes (#54)

Open [index.html](index.html) directly. To serve the pages locally from the repository root, run `python3 -m http.server 8099 -d prototypes` and visit http://localhost:8099/m2/. All runtime assets are bundled in this folder.

These static, bilingual prototypes follow [DESIGN.md](../../DESIGN.md). They use real browser controls and hand-written sample listings in data.js. No app server, CDN or database is required.

- [Design system](design-system.html) displays the palette and computed contrast ratios, type, character art, categories, controls and listing cards.
- [Resources directory](directory.html) supports text search, combined age groups, area, category, free-only filtering and eight results per page. Valley-wide services remain available with an area selected.
- [Resource detail](resource.html) opens the five-branch library example. Try the links on the index for translation notes, a long Spanish title, a Valley-wide service and report states.

## Tailwind

The pages are styled with Tailwind v4 utilities, the way #57 will build them.

- [app.css](app.css) is the Tailwind source. Its `@theme` block holds the design tokens: colors, fonts, type sizes, radii, shadows and breakpoints. It also has the base styles for headings, links and focus, and the character outlines, which target SVG internals.
- [m2.css](m2.css) is the built stylesheet, committed so the pages open without a build step. Don't edit it by hand.
- [ui.js](ui.js) builds the shared components from utility classes. Its class constants (`PILL`, `FIELD`, `TILE` and so on) are what #57's components should match.
- [theme.js](theme.js) names the color tokens for the swatches and contrast checks, reading their values from the stylesheet, and maps each Category to its drawing and tile color.

The prototype uses `@theme static` so every token reaches the page for theme.js. The app should use plain `@theme`.

After changing app.css or any class in the pages, rebuild m2.css from this folder:

```sh
npm install --no-save tailwindcss@4 @tailwindcss/cli@4
npx tailwindcss -i app.css -o m2.css
```

## Review issue #54

The approved layout B puts illustrated Categories before search and pairs a Resource photo with visit details. The switch in the header keeps the current page and filters. Use the footer’s sample notice to return to the examples.

1. At 390px and 1280px, open the design system in both languages. Expand the contrast checks and try the controls with a keyboard.
2. In the directory, choose a Category, combine age and area filters, clear an empty search, and go to page two. Open a Resource and switch languages.
3. On the library page check all five Directions links, the visit details and upcoming Events. Open the report form, submit without a reason, then select a reason and retry.
4. Open the gallery examples for the long Spanish title, Nevada 211, missing Price Note and automatic Translation Note.

See [the final tokens](../../DESIGN.md#m2-tokens-for-57) for the implementation handoff. Language, filters and saved listing IDs travel in the URL.

The wordmark opens the example gallery. Events jumps to the library’s upcoming Events. Fredoka and Nunito are bundled under the licenses in [fonts](fonts/). Sample photos are illustrative Unsplash images, identified by the image IDs in their filenames. Illustrations stand in for services without photos. The report form validates locally and never transmits input. Phone, website and directions links use the sample data and may open external apps or sites.
