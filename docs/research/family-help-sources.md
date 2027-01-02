# Sources for the healthcare and assistance trial

Research for the 6 higher-risk Listings in [#96](https://github.com/bradtaylorcodes/kids-do-vegas/issues/96). All sources were read on 2026-12-27. Only official provider or agency pages are allowed. This is a reading of published terms, not legal advice.

## Listings

The Editor approved the first five on 2026-12-28, then asked for Volunteers in Medicine's second clinic. All six are in [`candidates.csv`](../batches/family-help-trial/candidates.csv).

| Listing | Category | robots.txt | Terms |
|---|---|---|---|
| Southern Nevada Health District Immunization Clinic | Healthcare | Allows public pages, but not addresses with a query string | [Disclaimer](https://www.southernnevadahealthdistrict.org/about-us/disclaimer/) covers accuracy and liability, not reuse |
| Volunteers in Medicine of Southern Nevada | Healthcare | Allows everything | None found. "All rights reserved" footer |
| Nevada Check Up | Healthcare | Allows public pages | None found ([earlier research](nevada-dss.md)). "All Rights Reserved" footer |
| Nevada WIC | Family Assistance | Allows everything | None found. Links to the state privacy policy |
| Three Square Food Finder | Family Assistance | Allows public pages | [Legal notice](https://www.threesquare.org/legal-notice) covers accuracy and liability, not reuse |

Nothing found restricts taking facts. Use facts only, as with the parks.

## Found while checking

- **The Health District's hours differ by service.** Its [main facility page](https://www.southernnevadahealthdistrict.org/about-us/maps/southern-nevada-health-district-main-facility/) gives 7 a.m. to 6 p.m. for the building but 7 a.m. to 5 p.m. for immunizations, Monday to Thursday, with no walk-ins.
- **Volunteers in Medicine is only for people without any insurance** whose household income is within 250% of the federal poverty level. Its [patient page](https://vmsn.org/patient-services/) gives adults and children different ways to enroll.
- **WIC's clinic finder loads its list separately,** so saved page text has no clinic addresses. The Listing would cover the program and link to the finder.
- **Volunteers in Medicine is free.** Its [About page](https://vmsn.org/about-us/) says it "provides care and support at no cost". Its patient page doesn't mention cost.
- **Volunteers in Medicine has two clinics,** Ruffin Family and Paradise Park, with different addresses and hours. They're separate Listings with the same Organization.
- **The Food Finder's cost and ages aren't stated.** Three Square only says that one of its programs, TEFAP, is "at no cost". The Editor decided on 2026-12-30 to list it as Free and 0–18, and to correct it if someone reports a problem.
- **WIC gives no general phone number.** The 1-800 number on its contact page is only for "Verification of Certification", so it's left out.
- **The vaccine fee is from an older page.** The Health District's [Vaccines for Children page](https://www.southernnevadahealthdistrict.org/community-health-center/immunization-clinic/vaccines-for-children-program/) was updated in October 2024 and gives a fee set in 2014.

## Not used

- **Baby's Bounty:** its pages answer automated requests with HTTP 403, though robots.txt allows them. It would need opening in a real browser.
- **HELP of Southern Nevada:** its robots.txt allows public pages, but its programs weren't assessed. A possible replacement.
- **Nevada Health Centers:** answers automated requests, including for robots.txt, with HTTP 406.
