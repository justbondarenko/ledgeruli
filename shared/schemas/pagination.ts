import { z } from 'zod/v4'

/** The sizes the page-size select offers. */
export const PAGE_SIZES = [10, 15, 25, 50] as const
export const DEFAULT_PAGE_SIZE = 15

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce
    .number()
    .int()
    .refine((value) => (PAGE_SIZES as readonly number[]).includes(value), 'Unsupported page size.')
    .default(DEFAULT_PAGE_SIZE),
})

export type PaginationQuery = z.infer<typeof paginationQuerySchema>

/**
 * A page of rows plus the size of the set it came from — the list needs the
 * total to say "1–25 of 132" and to know whether there is a next page, and it
 * cannot count what it never fetched.
 */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  perPage: number
}

/** LIMIT/OFFSET for a page, clamped so an out-of-range page reads as empty. */
export function pageBounds({ page, perPage }: PaginationQuery) {
  return { limit: perPage, offset: (page - 1) * perPage }
}
