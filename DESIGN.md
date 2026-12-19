# Kids Do Vegas design guide

## Design direction

Build a modern, playful family discovery platform primarily
serving parents in Las Vegas, Nevada.

The visual identity should celebrate the Mojave Desert,
incorporating its natural colors, landscapes, wildlife and
vegetation into a distinctive, family-friendly experience.

The homepage should help a parent answer “What can we do with the kids
this weekend?” Put the personality in the landscape and characters.
Keep dates, prices, ages and navigation easy to scan.

### Current visual reference

The M2 prototypes live on the `54-m2-design-prototypes` branch, which is
kept for reference and never merged. Check it out and open
`prototypes/m2/index.html`, or see its [README](https://github.com/bradtaylorcodes/kids-do-vegas/blob/54-m2-design-prototypes/prototypes/m2/README.md).

The [design system](https://github.com/bradtaylorcodes/kids-do-vegas/blob/54-m2-design-prototypes/prototypes/m2/design-system.html) shows the approved
Red Rock scene, characters, colors and components. The [example gallery](https://github.com/bradtaylorcodes/kids-do-vegas/blob/54-m2-design-prototypes/prototypes/m2/index.html)
includes the bilingual Resource pages and their sample states.

Use layout B of the [Resources directory](https://github.com/bradtaylorcodes/kids-do-vegas/blob/54-m2-design-prototypes/prototypes/m2/directory.html)
as the reference for browsing. Show illustrated categories up front so
parents can see what they can search for without knowing the right keywords.

The [original homepage sketch](assets/kids-do-vegas-homepage-detailed.png)
informs the section order and animal poses. The [trailhead illustration](assets/homepage/desert-trailhead.png)
informs the geography and colors. Draw everything in the same flat vector
style as the current hero. Avoid pasting painted scenery or cropped
characters into the page.

## Homepage

1. **Header.** Pair the smiling yellow sun with the Kids Do Vegas wordmark.
   Keep Events, Resources, Areas and Saved easy to reach. On narrow screens,
   move the section links to a second row.
2. **Search.** Center “Big fun for little locals.” and a short description
   above a white, pill-shaped search field with a dark Search button.
   Keep the text and controls live and clear of the illustration.
3. **Events.** Open on **This weekend**. Offer **All week** and individual
   days with weekday and date together. Let parents combine age, area and
   **Free only** filters and reset them in one action. On phones, replace
   the age chips with a selector so all three filters stay visible.
4. **Family resources.** Use a Desert Sky band and colorful illustrated
   category tiles. Pair every icon with a plain-language label.
5. **Explore by area.** Use short place names and pin icons in rounded
   yellow buttons that lead to events in the selected area.

Use broad, gentle waves between the hero, events and resources. Keep the
controls and content aligned to a regular grid. Reserve cards for distinct
items such as events. Avoid nesting whole sections inside cards.

### Listings

Use real photography for events, venues and activities. In the current
layout, the day and date sit in a yellow badge at the top left of each
photo and a heart button sits at the top right. Below the photo, show the
title, time, area, age range and cost. Write out “Free” or the price so
color is never the only cue. The prototype uses four columns on wide
screens and two on phones.

## Primary visual references

### PBS Kids
https://pbskids.org/

- Bold, saturated colors
- Organic shapes and curved transitions
- Playful illustrations
- Large interactive elements
- Visual category-based navigation

### Lingokids
https://lingokids.com/

- Modern, polished family-friendly branding
- Bold, rounded typography
- Vibrant color blocking
- Expressive illustrations
- Playful animations and microinteractions
- Strong visual hierarchy
- Generous whitespace

## Secondary UX references

### Airbnb
https://www.airbnb.com/

- Search and filtering
- Location-based discovery
- Photography-driven cards
- Saved collections
- Map interactions

### Eventbrite
https://www.eventbrite.com/

- Event discovery
- Event detail pages
- Date-based filtering
- Event categorization

## Color palette

| Color | Hex | Use |
| --- | --- | --- |
| Midnight Desert | `#252D49` | Text, primary buttons and selected filters |
| Warm Ivory | `#FFFAF0` | Page background and light text on dark controls |
| Mojave Sunshine | `#FFCB45` | Sun mark, dates and area buttons |
| Desert Sky | `#55C4E8` | Resource section and category accents |
| Cactus Green | `#52B788` | Vegetation and category accents |
| Twilight Purple | `#A78BDF` | Wildflowers and category accents |
| Desert Sunset | `#FF7849` | Warm highlights and Sunbeam’s cap |
| Red Rock | `#C75B39` | Sandstone and warm illustration details |
| Desert Sand | `#F6E3C5` | Trail and age filters |
| Hero turquoise | `#59D6DF` | Open sky behind the headline and search |
| Warm brown | `#80422C` | Thin character outlines |

Use Midnight Desert text on bright fills. Check contrast in default,
selected, hover and focus states.

## Typography

- **Fredoka** for the wordmark, headings, event titles and date numerals.
  Start with weight 600, tight tracking and compact line spacing.
- **Nunito** for body copy, navigation, labels and controls. The prototype
  uses weight 650 for body copy and 850 for buttons.
- Give English and Spanish labels room to wrap. Keep headings and
  descriptions readable without shrinking them to fit the artwork.

## Illustration direction

### Red Rock Canyon

Build one continuous, full-width scene. Frame the valley with a branching
Joshua tree on the left and rounded red sandstone formations on the right.
Use pale diagonal bands across the rock faces, distant ridges, a winding
wash and small clusters of desert wildflowers. Leave the turquoise sky
open in the middle. Use flat shapes and layers of solid color for depth.

On desktop the hare and tortoise sit to the left of the search field and
the roadrunner faces inward from the right. On mobile, place the landscape
and all three animals below the search field. Keep ears, feet, tails and
the cap visible. Check the brim against the search field at tablet widths.

### Recurring characters

Reuse the same drawings in the hero, section headings and relevant empty
states. Keep the animals recognizable at small sizes.

| Character | Drawing | Section |
| --- | --- | --- |
| Black-tailed jackrabbit | **Mid-hop**. Long black-tipped ears, sandy coat, cream belly, bent front paws and powerful hind legs in mid-leap. | Explore by area |
| Mojave desert tortoise | **Sunbeam**. High golden-brown shell with distinct plates, stout scaly legs, tilted head, open smile and an orange cap. Leave off the bandana. | Family resources |
| Roadrunner | **Long stride**. Swept crest, cream breast, brown striped wing and tail, long beak and extended running legs. | Events |

Give the characters thin warm-brown contours and keep the landscape
unoutlined. Preserve darker facial details, whiskers, feet and shell markings.
The prototype uses stroke widths of 1.8 for the hare, 2.25 for Sunbeam and
0.85 for the roadrunner in their respective SVG coordinate systems. Match
the visual weight at the final display size.

For future illustrations, draw from the same Mojave setting, including
prickly pear cacti, bighorn sheep, desert sunsets and sunshine.

## Design principles

- Mobile-first responsive design
- Parent-focused usability
- Playful and approachable personality
- Bold typography
- Organic shapes and rounded corners
- Wavy and illustrated section transitions
- Subtle, purposeful animations
- Clear and intuitive navigation
- Accessible interactions

Keep tap targets at least 44 pixels high, show a visible keyboard focus
ring and respect reduced-motion preferences. Give icon-only controls
accessible names and hide purely decorative artwork from screen readers.

## Avoid

- Generic SaaS aesthetics
- Overly muted or beige-heavy palettes
- Excessive gradients
- Excessive card containers
- Casino, gambling and nightlife imagery
- Generic Las Vegas Strip aesthetics
- Overly childish navigation
- Copying existing brand assets or characters

## M2 tokens for #57

Use the approved Mojave design and layout B. Illustrated Categories lead the directory. The Resource page pairs visit details with the photo on desktop and puts them after the introduction on phones.

The prototypes are built with Tailwind v4. The `@theme` block in their [app.css](https://github.com/bradtaylorcodes/kids-do-vegas/blob/54-m2-design-prototypes/prototypes/m2/app.css) holds these tokens as Tailwind theme variables. Its breakpoints follow the Layout row: `sm` 641px, `md` 821px and `lg` 1001px, plus `xs` 386px and `xl` 1061px for small header and hero adjustments. Copy it into the app's stylesheet, using plain `@theme` instead of `@theme static`. The class lists in [ui.js](https://github.com/bradtaylorcodes/kids-do-vegas/blob/54-m2-design-prototypes/prototypes/m2/ui.js) show how each component uses them.

| Role | Final value |
| --- | --- |
| Page, cards and text | Ivory `#FFFAF0`, white `#FFFFFF`, ink `#252D49`. Use ink for text and 2px control borders. Use ivory on ink for selected and primary controls, white on ink for the footer. |
| Secondary and error text | `#4F5366` on white, `#972622` on ivory for errors |
| Focus | 3px `#57268A` ring with 3px offset. Use `#FFCB45` on ink and a white backing over photography. |
| Surfaces | Sky `#55C4E8`, hero `#59D6DF`, visit details and filter chips `#F6E3C5` |
| Tags | Age `#DAC8FC`, Free `#A9EAC8`, prices, dates and Translation Notes `#FFCB45`. Use ink text. |
| Category tiles | Parks and Family Assistance `#83D9AC`, Libraries and Sports `#80DAFA`, Museums `#FF9B75`, Indoor Play `#BFABEA`, Healthcare `#FFB3AE`, Music and Childcare `#FFCB45` |
| Illustration | Cactus `#52B788`, purple `#A78BDF`, sunset `#FF7849`, rock `#C75B39`, outline `#80422C`. Keep Red Rock decorative. Use brown for the active navigation underline on ivory. |
| Display | Fredoka 600, tracking −0.025em. H1 `clamp(2.3rem, 4.5vw, 4rem)`, Resource H1 `clamp(2.15rem, 4.3vw, 4rem)`, H2 `clamp(1.7rem, 3vw, 2.5rem)`, H3 `clamp(1.3rem, 2vw, 1.55rem)`. Line heights 1.04 for H1–H2 and 1.12 for H3. |
| Text | Nunito 650 at 16px on phones and 17px on desktop, line height 1.45. Metadata 750, labels and controls 850. Labels 13–15px, controls 16px. Self-host both variable fonts. |
| Corner radii | Fields 16px, date stamps 17px, tags and menus 20px, tiles and cards 24px, visit panel and dialogs 28px, portrait 24px on phones and 36px on desktop, search 60px, pills 99px |
| Spacing | 6px tag gap, 12px inline gap, 16px fact rows, 24px dialog padding. Phone / desktop section padding 28 / 40px, tile gaps 10 / 14px, listing grid row × column gaps 18 × 10 / 24 × 18px. |
| Layout | At 640px and below use 92% width. Otherwise use 91% up to 1160px. Stack visit details and use two listing columns at 820px and below. Use three listing columns from 821px through 1000px and four above 1000px. |
