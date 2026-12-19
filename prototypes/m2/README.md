# M2 design prototypes (#54)

Throwaway HTML for the design system, the Resources directory and the Resource page. Never merged into the app.

```sh
python3 -m http.server 8099 -d prototypes/m2   # then open http://localhost:8099
```

The black bar at the bottom of each page switches language (EN/ES), font pairing (1–3) and the variants of each page. State is in the query string, so every view has a URL.

- `theme.js`: the tokens, as a Tailwind v4 `@theme static` block plus three small utilities (`chip`, `card`, `pill-title`). #57 copies it into the public stylesheet. Use plain `@theme` there, because the app doesn't read unused tokens at runtime.
- `data.js`: hand-written sample content, including a Resource with five Locations, Valley-wide Resources, a Resource with no Price Note, Automatic and Not translated Listings, and long Spanish titles.
- `ui.js`: shared components (header, band, cards, chips, footer) and the prototype bar.

Checked with axe (WCAG 2.2 A/AA plus best practice) at 390px and 1280px in both languages, with no violations and no horizontal scroll. The design-system page computes every colour pairing's contrast from the tokens.

Placeholders: Category art is emoji, and the mascots are rough crops from `assets/kids-do-vegas-homepage-detailed.png`.
