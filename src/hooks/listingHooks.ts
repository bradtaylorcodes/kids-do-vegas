import type { CollectionConfig } from 'payload'

import { queueTranslation } from '../jobs/translateListing'
import { revalidatePublicPages } from './revalidatePublicPages'

/** The hooks every Listing collection has: public page revalidation and automatic translation. */
export const listingHooks = () => {
  const revalidation = revalidatePublicPages()
  return {
    ...revalidation,
    afterChange: [...revalidation.afterChange, queueTranslation],
  } satisfies CollectionConfig['hooks']
}
