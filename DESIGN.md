# Kids Do Vegas design guide

This guide records the look of the site and the reasons behind it. Exact
values, such as colors, type sizes, radii and breakpoints, live in the
Tailwind `@theme` block in the app's stylesheet. Each page's layout lives
in its code and its ticket. If the code and this guide disagree on a value,
the code is right. If they disagree on a rule, fix the code or change the
rule here on purpose.

## Direction

Kids Do Vegas is a modern, playful family discovery site for parents in
the Las Vegas Valley. It celebrates the Mojave Desert: its colors,
landscapes, wildlife and plants.

Every page should help a parent answer “What can we do with the kids?”
Put the personality in the landscape and characters. Keep dates, prices,
ages and navigation easy to scan.

## References

- [PBS Kids](https://pbskids.org/): bold, saturated color, organic shapes,
  large controls and visual category navigation
- [Lingokids](https://lingokids.com/): polished family branding, rounded
  type, color blocking, clear hierarchy and generous whitespace
- [Airbnb](https://www.airbnb.com/): search and filters, location-based
  discovery, photo-led cards and saved items
- [Eventbrite](https://www.eventbrite.com/): event discovery, detail pages
  and date filters

## Color

| Token | Use |
| --- | --- |
| `ink` (Midnight Desert) | Text, 2px control borders, primary buttons and selected filters |
| `paper` (Warm Ivory) | Page background, and text on ink controls |
| `gold` (Mojave Sunshine) | The sun mark, dates, prices and area buttons |
| `sky` (Desert Sky) | The resources band and category accents |
| `turquoise` | Open sky behind the hero headline and search |
| `sand` (Desert Sand) | Trails, visit details and filter chips |
| `leaf`, `purple`, `sunset`, `rock` | Illustration and category accents |
| `brown` | Character outlines and the active navigation underline |

- Use ink text on bright fills.
- Meet WCAG 2.2 AA contrast in default, hover, selected and focus states.
- Never use color as the only cue. Write out “Free” or the price.
- Keep Red Rock decorative. Don't use it for text or controls.

The approved values are recorded in
[#54](https://github.com/bradtaylorcodes/kids-do-vegas/issues/54).

## Typography

- **Fredoka** for the wordmark, headings, event titles and date numerals.
  Use tight tracking and compact line spacing.
- **Nunito** for body copy, navigation, labels and controls. Use heavier
  weights for labels and controls than for body copy.
- Self-host both fonts.
- Leave room for English and Spanish labels to wrap. Never shrink a
  heading or description to fit the artwork.

## Layout

- Design for phones first.
- Align controls and content to a regular grid.
- Use broad, gentle waves between major sections.
- Use rounded corners and pill-shaped controls.
- Reserve cards for distinct items such as Events and Resources. Never
  nest whole sections inside cards.
- Give inner pages a short colored header band with Category art or a
  character.
- Show illustrated Categories up front, so parents can see what's
  available without knowing the right keywords.
- Lead listings with real photography of the event, venue or activity.
  Keep the title, time, area, age range and cost easy to scan.
- Pair every icon with a plain-language label.
- Keep animation subtle and purposeful.

## Illustration

Draw everything in flat vector shapes with layers of solid color for
depth. Never paste painted scenery or cropped characters into a page.
Keep text and controls live and clear of the artwork. On phones, place
scenes below the search field instead of behind it.

### Red Rock Canyon

The landscape is one continuous, full-width scene. A branching Joshua
tree frames the valley on the left and rounded red sandstone formations
frame it on the right. Pale diagonal bands cross the rock faces, with
distant ridges, a winding wash and small clusters of desert wildflowers.
The turquoise sky stays open in the middle. The landscape has no outlines.

The [trailhead illustration](assets/homepage/desert-trailhead.png) shows
the geography and colors. The [original homepage sketch](assets/kids-do-vegas-homepage-detailed.png)
shows the animal poses.

### Characters

| Character | Drawing | Section |
| --- | --- | --- |
| Black-tailed jackrabbit | **Mid-hop**. Long black-tipped ears, sandy coat, cream belly, bent front paws and powerful hind legs in mid-leap. | Areas |
| Mojave desert tortoise | **Sunbeam**. High golden-brown shell with distinct plates, stout scaly legs, tilted head, open smile and an orange cap. No bandana. | Resources |
| Roadrunner | **Long stride**. Swept crest, cream breast, brown striped wing and tail, long beak and extended running legs. | Events |

- Reuse the same drawings in the hero, section headings and empty states.
- Give characters thin warm-brown contours, with darker facial details,
  whiskers, feet and shell markings.
- Keep them recognizable at small sizes, with ears, feet, tails and the
  cap visible.
- Draw new illustrations from the same Mojave setting, such as prickly
  pear cacti, bighorn sheep, desert sunsets and sunshine.

## Accessibility

- Keep tap targets at least 44px high.
- Show a visible keyboard focus ring on every control.
- Respect reduced-motion preferences.
- Give icon-only controls accessible names.
- Hide purely decorative artwork from screen readers.

## Avoid

- Generic SaaS aesthetics
- Muted or beige-heavy palettes
- Heavy gradients
- Excessive card containers
- Casino, gambling and nightlife imagery
- Generic Las Vegas Strip aesthetics
- Childish navigation
- Copying existing brand assets or characters
