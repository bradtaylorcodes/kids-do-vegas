# Research batches

Files for finding and drafting Listings with AI ([#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96)). Each folder is one batch. Nothing here reaches the site or the database.

```sh
pnpm batch:save docs/batches/parks-trial stupak https://...   # save a page's text as pages/stupak.txt
pnpm batch:judge docs/batches/parks-trial                     # the second AI pass, writes support.json
pnpm batch:check docs/batches/parks-trial                     # every automatic check, writes results.json
```

`batch:save` refuses a site that `batch.json` doesn't let the agent use. `batch:judge` runs the `claude` command on your computer, on your account.

`batch:check` prints what's wrong with every researched Listing. A Listing with no problems is `ready`. Any problem makes it `needs-you`.

| File | What it holds | In git |
|---|---|---|
| `candidates.csv` | The candidate list. The Editor sets `decision` to `trial`, `later` or `drop`. Only `trial` rows are researched | Yes |
| `batch.json` | Each site the batch may use, what its terms and robots.txt say, and whether the agent or only the Editor may save its pages | Yes |
| `pages/*.txt` | The saved text of each page. It's other sites' content and this repository is public, so it stays on the Editor's computer | No |
| `listings/*.json` | One researched Listing per file | Yes |
| `support.json` | Verdicts from the second AI pass | Yes |
| `results.json` | The latest check | No |

The exact fields are in [`src/batches/format.ts`](../../src/batches/format.ts). An unknown or misspelt field is an error.

## A Listing file

```json
{
  "candidate": "Oak Park",
  "kind": "place",
  "categories": ["parks-playgrounds"],
  "area": "downtown-central",
  "website": "https://parks.example.gov/oak",
  "description": "A small park with a playground and summer water play.",
  "sources": {
    "city": {
      "url": "https://parks.example.gov/oak",
      "page": "oak.txt",
      "readOn": "2026-12-27",
      "savedBy": "agent"
    }
  },
  "facts": [
    { "field": "title", "value": "Oak Park", "source": "city", "quote": "Oak Park" },
    {
      "field": "amenity",
      "value": "Splash pad",
      "season": { "startMonth": 5, "startDay": 1, "endMonth": 9, "endDay": 30 },
      "source": "city",
      "quote": "splash pad, open May 1 to September 30"
    }
  ],
  "suggestions": { "ageRange": { "min": 0, "max": 227 }, "amenities": ["Zip line"] },
  "conflicts": [{ "field": "hours", "note": "The sign page says 10 p.m., the list says 11 p.m." }]
}
```

- **`candidate`** is the exact name in `candidates.csv`.
- **Facts** are `title`, `address`, `phone`, `hours`, `schedule`, `costTier`, `priceNote`, `ageRange`, `season` and `amenity`. Only `amenity` can repeat. Leave out anything the page doesn't state.
- **Splash pads and pools** need a season. The site shows an Amenity without one as open all year, so the check sends those to the Editor.
- **Ages** are in months, as Listings store them. 18 years as an oldest age is 227.
- **`area`** isn't quoted, because it's decided from the address. It must match the candidate list the Editor approved.
- **`website`** must be the URL of one of the sources.
- **`suggestions`** hold what the agent thinks but no page states. A suggested Age Range keeps a Listing in `needs-you`.

## Rules for public parks

Park pages rarely say that entry is free or who a park is for. The Editor approved two rules for public parks on 2026-12-27, turned on in `batch.json`:

- **`freeUnlessFeeStated`**: Free, unless a page we read mentions an entry or parking fee.
- **`allAgesUnlessStated`**: All Ages, unless a page limits the whole park to certain ages. If the agent doubts it, it suggests an Age Range instead, which the Editor decides.

`results.json` lists these under `byRule`, so they're never shown as quoted facts. Only turn them on for batches of public parks. A fee or age limit that is only on a page we didn't read is missed.

## The second AI pass

A separate Claude sees only one Listing's saved pages and its claims, with no tools and none of the agent's notes. It says whether the text supports each claim, including the description and the two rules. It catches what the other checks can't, such as City Hall's phone number in the footer of a park's page. Its verdict repeats the claim (`src/batches/claims.ts`), so changing a fact makes the old verdict stop counting. Its instructions are in `src/batches/support.ts`.

## What the checks don't cover

- **Listings already on the site.** Duplicates are only looked for within the batch, because these files never touch the database. The import command must compare against the site.
- **How a page was saved.** The quote check is only as good as the saved text. Save pages with `batch:save`, never by having the AI write them out.
