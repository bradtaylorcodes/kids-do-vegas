import config from '@payload-config'
import { getPayload, type CollectionSlug, type Payload } from 'payload'

export const getTestPayload = async (): Promise<Payload> => getPayload({ config })

/** Removes every record from a collection so each test starts from empty. */
export const clearCollection = async (
  payload: Payload,
  collection: CollectionSlug,
): Promise<void> => {
  await payload.delete({ collection, where: {}, overrideAccess: true })
}
