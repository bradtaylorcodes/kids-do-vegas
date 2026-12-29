# Publish researched Listings from a sample

Accepted for [#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96).

AI researches Listings in batches, and the Editor may publish a batch after checking only a sample of it. One person can't hand-check enough Places and Services to make the site a one-stop shop. We accept a small number of minor errors in low-risk Listings in return for covering the whole valley, and we tell visitors how each Listing was checked.

This only applies to a Listing that is `ready`: every fact has a quote found in the saved page, a separate AI pass agreed with it, and nothing conflicts or is missing ([how batches work](../batches/README.md)). The import command creates only `ready` Listings and higher-risk ones the Editor approved, always as drafts. Publishing stays a person's step.

The parks trial passed: the 10 sampled parks had no serious errors, at most 1 in 20 of the facts checked was wrong, and at least two-thirds of the parks were `ready`.

## Decisions

- **Healthcare, Family Assistance and Childcare are never sampled.** The checks send every one to the Editor, because a wrong fact there can cost a family help it needs. One is imported only after the Editor marks every fact right, and changing a fact undoes that.
- **The Editor samples about 10 Listings per batch**, and more for the first batch of a new type. A serious error (the wrong place, a closed park or an invented Amenity) stops the batch.
- **A researched Listing starts without Last Verified.** That date means a person checked it. Visitors see a separate Checked Date instead, "Checked against the official website on…", taken from when the sources were read.
- **Rules are recorded as rules.** Free, All Ages and the usual splash pad season can be filled in for public parks. They are never recorded as something a page says.
- **Evidence stays with the Listing, for the Editor only.** Quotes are other sites' words, so field access keeps them out of the public API.
- **Importing never changes an existing Listing.** The Editor's edits always win, and a likely duplicate is skipped.

## Considered Options

- **The Editor checks every Listing**: the safest, but too slow for one person. It remains the rule for higher-risk Categories.
- **Publish straight from the import**: rejected. A bad batch would be live before anyone looked at it.
- **Treat researched Listings as hand-entered**: no schema change, but every one would claim that a person checked it that day.

## Consequences

- Some errors will reach visitors. Problem Reports are how we hear about them.
- The Checked Date goes stale until rechecks exist (Stage 3 of #96), which must ship before the first researched Listings are 6 months old.
