import type { Paginated } from '#shared/schemas/pagination'

/** "1–25 of 132", or "0 of 0" when there is nothing to show. */
export function pageRangeLabel({ items, total, page, perPage }: Paginated<unknown>): string {
  if (total === 0 || items.length === 0) return `0 of ${total}`

  const first = (page - 1) * perPage + 1
  return `${first}–${first + items.length - 1} of ${total}`
}

export function pageCount(total: number, perPage: number): number {
  return Math.max(1, Math.ceil(total / perPage))
}
