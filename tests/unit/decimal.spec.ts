import { describe, expect, it } from 'vitest'
import {
  addDecimals,
  compareDecimals,
  divideDecimalByInteger,
  divideDecimals,
  multiplyDecimals,
  subtractDecimalsClamped,
} from '#shared/utils/decimal'

describe('decimal calculations', () => {
  it.each([
    ['100', '2.6076', '260.76'],
    ['0.1', '2.6076', '0.26076'],
    ['1234.56', '3.0001', '3703.803456'],
    ['0.000000000001', '0.000000000001', '0.000000000000000000000001'],
  ])('multiplies %s by %s exactly', (amount, rate, expected) => {
    expect(multiplyDecimals(amount, rate)).toBe(expected)
  })

  it('normalises a rate quoted per ten units', () => {
    expect(divideDecimalByInteger('17.2414', 10)).toBe('1.72414')
  })

  it.each([
    ['100', '250', '350'],
    ['12.3', '4.56', '16.86'],
    ['0.0001', '0.0009', '0.001'],
    ['0', '0', '0'],
    ['1000.5', '0.5', '1001'],
    ['99.9999999999', '0.0000000001', '100'],
  ])('adds %s + %s exactly to %s', (left, right, expected) => {
    expect(addDecimals(left, right)).toBe(expected)
  })

  it.each([
    ['2.7', '2.700', 0],
    ['99999.99', '100000', -1],
    ['500000.01', '500000', 1],
  ] as const)('compares %s and %s as %i', (left, right, expected) => {
    expect(compareDecimals(left, right)).toBe(expected)
  })

  it.each([
    ['500000', '125000.25', '374999.75'],
    ['100000', '100000', '0'],
    ['100000', '125000', '0'],
  ])('subtracts %s - %s clamped to %s', (left, right, expected) => {
    expect(subtractDecimalsClamped(left, right)).toBe(expected)
  })

  it.each([
    ['260.76', '100', 4, '2.6076'],
    ['12500000', '500000', 2, '25'],
    ['2', '3', 4, '0.6667'],
    ['0', '500000', 2, '0'],
    ['1.23500000', '1', 2, '1.24'],
  ] as const)('divides %s by %s at precision %i to %s', (dividend, divisor, precision, expected) => {
    expect(divideDecimals(dividend, divisor, precision)).toBe(expected)
  })
})
