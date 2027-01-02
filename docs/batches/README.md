# Research batches

Files for finding and drafting Listings with AI ([#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96)). Each folder is one batch. Don't end a folder's name with another batch's whole name (`henderson-parks-trial`), because the admin finds a batch by text its Source IDs contain. Only `batch:import` touches the database, and it only creates drafts.

```sh
pnpm batch:save docs/batches/parks-trial stupak https://...   # save a page's text as pages/stupak.txt
pnpm batch:judge docs/batches/parks-trial                     # the second AI pass, writes support.json
pnpm batch:check docs/batches/parks-trial                     # every automatic check, writes results.json
pnpm batch:review docs/batches/parks-trial                    # the Editor's review page, writes review.json
pnpm batch:import docs/batches/parks-trial                    # shows what an import would create; --write creates it
```

`batch:save` refuses a site that `batch.json` doesn't let the agent use. Some sites refuse plain requests, often with HTTP 403. If their terms and robots.txt allow it, the agent can open the page in a real browser instead. Stop if the site asks for a login or a CAPTCHA. For a page saved from a browser, by the agent or the Editor, add the file's path after the URL. `batch:judge` runs the `claude` command on your computer, on your account.

`batch:check` prints what's wrong with every researched Listing. A Listing with no problems is `ready`. Any problem makes it `needs-you`.

| File | What it holds | In git |
|---|---|---|
| `candidates.csv` | The candidate list. The Editor sets `decision` to `trial`, `later` or `drop`. Only `trial` rows are researched | Yes |
| `batch.json` | Each site the batch may use, what its terms and robots.txt say, and whether the agent or only the Editor may save its pages. `cityData` marks a city's open data, so visitors aren't told it was the official website | Yes |
| `pages/*.txt` | The saved text of each page. It's other sites' content and this repository is public, so it stays on the Editor's computer | No |
| `listings/*.json` | One researched Listing per file | Yes |
| `support.json` | Verdicts from the second AI pass | Yes |
| `results.json` | The latest check | No |
| `review.json` | The Editor's mark on each fact, notes and time spent. This repository is public, so it stays on the Editor's computer | No |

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
- **Facts** are `title`, `organization`, `address`, `phone`, `hours`, `schedule`, `costTier`, `priceNote`, `ageRange`, `season` and `amenity`. Only `amenity` can repeat. Leave out anything the page doesn't state.
- **`organization`** is who runs it, when that's a larger group than the Listing, such as the Health District for its immunization clinic. A Listing covers one place or service a family would look for, so another clinic is another Listing.
- **Splash pads and pools** need a season, stated or by rule. The site shows an Amenity without one as open all year, so the check sends those to the Editor.
- **Ages** are in months, as Listings store them. 18 years as an oldest age is 227.
- **`area`** isn't quoted, because it's decided from the address. It must match the candidate list the Editor approved.
- **`website`** must be one of the sources, or an address given on their pages.
- **`editorConfirmed`** records what the Editor told us, like `{ "note": "The park is open.", "on": "2026-12-27" }`. It clears the closed check, and the second AI pass takes it as true. Never add one the Editor didn't say.
- **`editorDecided`** holds a cost or Age Range the Editor chose because no page states it, like `{ "costTier": "free", "note": "Update it if someone reports a fee.", "on": "2026-12-30" }`. The Listing's evidence records it as the Editor's decision. Never add one the Editor didn't make.
- **`suggestions`** hold what the agent thinks but no page states. A suggested Age Range keeps a Listing in `needs-you`.

## Rules for public parks

Park pages rarely say that entry is free, who a park is for or when a splash pad runs. The Editor approved three rules for public parks on 2026-12-27, turned on in `batch.json`:

- **`freeUnlessFeeStated`**: Free, unless a page we read mentions an entry or parking fee.
- **`allAgesUnlessStated`**: All Ages, unless a page limits the whole park to certain ages. If the agent doubts it, it suggests an Age Range instead, which the Editor decides.
- **`splashPadSeason`**: the season for a splash pad whose page gives none. The Editor gave May 1 to September 30 as usual for the valley. The county opened its splash pads earlier than that in 2026.

`results.json` lists these under `byRule`, so they're never shown as quoted facts. Only turn them on for batches of public parks. A fee or age limit that is only on a page we didn't read is missed.

## The second AI pass

A separate Claude sees only one Listing's saved pages and its claims, with no tools and none of the agent's notes. It says whether the text supports each claim, including the description and the Free and All Ages rules. It catches what the other checks can't, such as City Hall's phone number in the footer of a park's page. Its verdict repeats the claim (`src/batches/claims.ts`), so changing a fact makes the old verdict stop counting. Its instructions are in `src/batches/support.ts`.

## The review

`batch:review` opens a page on your computer that shows each fact beside its quote and a link to its source. Mark anything wrong or seriously wrong (the wrong place, a closed park or an Amenity that isn't there), then choose **Everything else is right**. What your own rules filled in is shown but not reviewed. It saves as you go, counts your time and shows the trial's three pass criteria. A fact that changes has to be checked again.

`sample` in `batch.json` limits the review to those candidates. Draw it at random from the `ready` Listings, so it says something about the rest. For the parks trial, on 2026-12-27, that was one from each Area and a second from three Areas also picked at random. Don't swap a Listing out after seeing it.

## The import

`batch:import` runs every check again and creates each `ready` Listing as a draft, with its Location, its Organization, its evidence and what the rules filled in. A healthcare, family assistance or childcare Listing is never `ready`. It's created once that is its only problem, everything about it is marked right in `batch:review` and it has no note there. `review.json` isn't in git, so import on the computer you reviewed on. Without `--write` it only shows the plan. An Organization is matched by name, and a new one is created with only its name, so check the plan for one that's already there under another name, and add its website in the admin. It skips, and says why:

- any other Listing that needs the Editor
- one that was imported before, even if the Editor has renamed or changed it since. It's recognised by the batch folder's name and `candidate`, so don't rename either after importing
- one with the same name, address or website as any Place or Service in the database, including drafts, or the same phone and a similar name
- one whose address may or may not be an existing Location, because only one has a suite, the ZIP codes disagree or the Area is different

Visitors see when and where its facts were read, not the import date. With several sources, that's the one read first. Importing to a preview or production, and publishing, are in [operations.md](../operations.md#importing-a-research-batch). Why a sample is enough: [ADR 0006](../adr/0006-publish-researched-listings-from-a-sample.md).

## After the import

Once a Listing is imported, the database holds the real version, with its evidence, and the Editor's changes are made there. A batch is finished when every `trial` candidate is imported and published, or changed to `later` or `drop`. Then:

- **Delete `listings/` and `support.json`**, so an out-of-date copy of the facts isn't mistaken for the real one. Git history keeps them.
- **Keep `candidates.csv`**, which holds the Editor's decisions and the candidates for later batches, and **`batch.json`**, which records what each site allows.

Rechecks ([#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96), Stage 3) start from the evidence in the database, not these files.

## What the checks don't cover

- **Listings already on the site.** `batch:check` only looks for duplicates within the batch. `batch:import` compares with the database.
- **How a page was saved.** The quote check is only as good as the saved text. Save pages with `batch:save`, never by having the AI write them out.
