import { describe, expect, it } from 'vitest'
import { addMonths, formatDate, rollingMonths } from '#shared/utils/dates'

describe('formatDate', () => {
  it('formats YYYY-MM-DD date into long US format', () => {
    expect(formatDate('2026-09-18')).toBe('September 18, 2026')
    expect(formatDate('2026-01-05')).toBe('January 5, 2026')
  })

  it('formats ISO datetime strings', () => {
    expect(formatDate('2026-09-18T00:00:00.000Z')).toContain('2026')
  })

  it('returns empty string for empty input', () => {
    expect(formatDate('')).toBe('')
  })
})

describe('month stepping utilities', () => {
  it('steps forward and backward across year boundaries', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonths('2026-11', -11)).toBe('2025-12')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
  })

  it('builds a 12-month rolling sequence oldest to newest', () => {
    const months = rollingMonths('2026-11', 12)
    expect(months).toHaveLength(12)
    expect(months[0]).toBe('2025-12')
    expect(months[11]).toBe('2026-11')
  })
})
