import { APIError, type CollectionBeforeDeleteHook, type CollectionSlug } from 'payload'

/** "1 Resource", "2 Resources". */
export const countOf = (count: number, noun: string): string =>
  `${count} ${noun}${count === 1 ? '' : 's'}`

/**
 * Refuses to delete a record while records in another collection still point to it, and
 * says what to do instead. Postgres refuses the delete too (a restrictive or NOT NULL
 * foreign key); this hook gives the Editor a clear message.
 */
export const refuseDeleteWhileUsed =
  ({
    by,
    field,
    message,
  }: {
    by: CollectionSlug
    field: string
    message: (count: number) => string
  }): CollectionBeforeDeleteHook =>
  async ({ id, req }) => {
    const { totalDocs } = await req.payload.count({
      collection: by,
      where: { [field]: { equals: id } },
      req,
    })
    if (totalDocs > 0) throw new APIError(message(totalDocs), 409, undefined, true)
  }
