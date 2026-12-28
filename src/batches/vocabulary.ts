import { referenceAreas, referenceCategories } from '../seed/reference'

export const areaSlugs = new Set(referenceAreas.map(({ slug }) => slug))
export const categorySlugs = new Set(referenceCategories.map(({ slug }) => slug))

/** The Editor checks every Listing in these Categories (#96). */
export const higherRiskCategories = new Set(['healthcare', 'family-assistance', 'childcare'])

/** The Amenities the Editor approved for each Category (#96). Others can only be suggested. */
export const approvedAmenities: Record<string, string[]> = {
  'parks-playgrounds': [
    'Playground',
    'Splash pad',
    'Restrooms',
    'Shaded play area',
    'Picnic area',
    'Sports fields',
    'Sports courts',
    'Skate park',
    'Walking trail',
    'Dog park',
    'Swimming pool',
    'Fishing pond',
  ],
}

/** Amenities that usually close for part of the year. Without a season, the site shows them all year. */
export const seasonalAmenities = new Set(['Splash pad', 'Swimming pool'])

/** Sites #96 rules out, including their subdomains. */
export const refusedSites = [
  'google.com',
  'goo.gl',
  'yelp.com',
  'facebook.com',
  'instagram.com',
  'x.com',
  'twitter.com',
  'tiktok.com',
  'nextdoor.com',
  'findhelp.org',
  'nevada211.org',
]
