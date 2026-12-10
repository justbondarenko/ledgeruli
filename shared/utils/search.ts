/**
 * Everything the lists search on is text a person types badly: a client's name
 * in the wrong case, an invoice number without its prefix, an amount with or
 * without the thousands separator. Both sides are flattened the same way so
 * "7400.55", "7,400.55" and "INV-2026-0007" all find what they should.
 */
export function normalizeSearch(value: string): string {
  return value.toLowerCase().replace(/[\s,]/g, '')
}

/** The query as SQL should see it: lower case, no spaces or separators. */
export function searchNeedle(query: string): string {
  return normalizeSearch(query)
}

export function matchesSearch(query: string, fields: Array<string | null | undefined>): boolean {
  const needle = normalizeSearch(query)
  if (!needle) return true

  return fields.some((field) => field && normalizeSearch(field).includes(needle))
}
