import { describe, expect, it } from 'vitest'
import { getMonthlyReport, nextMonth } from '../../server/db/reports'
import type { D1Database } from '../../server/utils/bindings'

describe('reports business logic and aggregation', () => {
  it('calculates nextMonth across year boundary', () => {
    expect(nextMonth('2026-03')).toBe('2026-04')
    expect(nextMonth('2026-12')).toBe('2027-01')
    expect(nextMonth('2026-09')).toBe('2026-10')
  })

  it('aggregates income and computes 1% tax accurately', async () => {
    const mockDb = {
      prepare: () => ({
        bind: () => ({
          all: async () => ({
            results: [
              { amount: '1000', currency: 'USD', gel_amount: '2700' },
              { amount: '500', currency: 'USD', gel_amount: '1350.5' },
              { amount: '200', currency: 'EUR', gel_amount: '580.25' },
            ],
          }),
        }),
      }),
    } as unknown as D1Database

    const report = await getMonthlyReport(mockDb, '2026-09')

    expect(report.month).toBe('2026-09')
    expect(report.transactionCount).toBe(3)
    expect(report.totalUsd).toBe('1500')
    expect(report.totalEur).toBe('200')
    expect(report.hasEur).toBe(true)
    expect(report.totalGel).toBe('4630.75')
    // 4630.75 * 0.01 = 46.3075
    expect(report.taxDueGel).toBe('46.3075')
  })

  it('handles empty month with zeroes', async () => {
    const mockDb = {
      prepare: () => ({
        bind: () => ({
          all: async () => ({
            results: [],
          }),
        }),
      }),
    } as unknown as D1Database

    const report = await getMonthlyReport(mockDb, '2026-01')

    expect(report.month).toBe('2026-01')
    expect(report.transactionCount).toBe(0)
    expect(report.totalUsd).toBe('0')
    expect(report.totalEur).toBeNull()
    expect(report.hasEur).toBe(false)
    expect(report.totalGel).toBe('0')
    expect(report.taxDueGel).toBe('0')
  })
})
