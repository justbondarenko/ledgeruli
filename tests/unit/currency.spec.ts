import { describe, expect, it } from 'vitest'
import { CURRENCY_SYMBOLS, formatCompactCurrency, formatCurrency } from '#shared/utils/currency'

describe('formatCurrency', () => {
  it('formats known currencies with symbol and two decimal places', () => {
    expect(formatCurrency('100', 'USD')).toBe('$ 100.00')
    expect(formatCurrency('1500.5', 'EUR')).toBe('€ 1,500.50')
    expect(formatCurrency('260.76', 'GEL')).toBe('₾ 260.76')
  })

  it('accepts numbers as amount input', () => {
    expect(formatCurrency(1234.56, 'USD')).toBe('$ 1,234.56')
  })

  it('falls back to currency code when unknown', () => {
    expect(formatCurrency('50', 'GBP')).toBe('GBP 50.00')
  })

  it('exposes CURRENCY_SYMBOLS mapping', () => {
    expect(CURRENCY_SYMBOLS.USD).toBe('$')
    expect(CURRENCY_SYMBOLS.EUR).toBe('€')
    expect(CURRENCY_SYMBOLS.GEL).toBe('₾')
  })
})

describe('formatCompactCurrency', () => {
  it('abbreviates values with more than five integer digits', () => {
    expect(formatCompactCurrency('100000', 'USD')).toBe('$ 100K')
    expect(formatCompactCurrency('1250000', 'EUR')).toBe('€ 1.3M')
  })

  it('keeps exact cents for values with up to five integer digits', () => {
    expect(formatCompactCurrency('99999.99', 'USD')).toBe('$ 99,999.99')
    expect(formatCompactCurrency('10451.2', 'GEL')).toBe('₾ 10,451.20')
    expect(formatCompactCurrency('104.512', 'GEL')).toBe('₾ 104.51')
    expect(formatCompactCurrency('0', 'USD')).toBe('$ 0.00')
  })
})
