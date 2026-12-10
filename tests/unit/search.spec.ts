import { describe, expect, it } from 'vitest'
import { matchesSearch, normalizeSearch } from '#shared/utils/search'

describe('normalizeSearch', () => {
  it('flattens case, spaces and thousands separators', () => {
    expect(normalizeSearch('INV-2026-0007')).toBe('inv-2026-0007')
    expect(normalizeSearch('  Northwind  GmbH ')).toBe('northwindgmbh')
    expect(normalizeSearch('7,400.55')).toBe('7400.55')
  })
})

describe('matchesSearch', () => {
  const invoice = ['INV-2026-0007', 'Northwind Software GmbH', '7400.55', '7,400.55']

  it('matches everything on an empty query', () => {
    expect(matchesSearch('', invoice)).toBe(true)
    expect(matchesSearch('   ', invoice)).toBe(true)
  })

  it('finds an invoice by any of its fields, however it is typed', () => {
    expect(matchesSearch('0007', invoice)).toBe(true)
    expect(matchesSearch('inv-2026-0007', invoice)).toBe(true)
    expect(matchesSearch('northwind', invoice)).toBe(true)
    expect(matchesSearch('NORTHWIND SOFTWARE', invoice)).toBe(true)
    // The stored figure and the one on screen both have to hit.
    expect(matchesSearch('7400.55', invoice)).toBe(true)
    expect(matchesSearch('7,400.55', invoice)).toBe(true)
  })

  it('does not match what is not there', () => {
    expect(matchesSearch('acme', invoice)).toBe(false)
    expect(matchesSearch('0008', invoice)).toBe(false)
  })

  it('skips fields a record does not have', () => {
    expect(matchesSearch('anything', [null, undefined, ''])).toBe(false)
    expect(matchesSearch('acme', ['Acme', null])).toBe(true)
  })
})
