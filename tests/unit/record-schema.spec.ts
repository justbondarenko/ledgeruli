import { describe, expect, it } from 'vitest'
import { recordInputSchema } from '#shared/schemas/record'

describe('record input schema', () => {
  it('accepts a valid record', () => {
    expect(
      recordInputSchema.safeParse({
        date: '2026-09-18',
        amount: '1250.75',
        currency: 'USD',
        notes: 'Invoice 42',
      }).success,
    ).toBe(true)
  })

  it.each([
    [{ date: '2026-02-30', amount: '1', currency: 'USD' }, 'invalid calendar date'],
    [{ date: '2026-09-18', amount: '-1', currency: 'USD' }, 'negative amount'],
    [{ date: '2026-09-18', amount: '1', currency: 'GBP' }, 'unknown currency'],
  ])('rejects an %s', (input) => {
    expect(recordInputSchema.safeParse(input).success).toBe(false)
  })
})
