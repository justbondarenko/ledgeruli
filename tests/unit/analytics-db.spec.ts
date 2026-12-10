import { describe, expect, it } from 'vitest'
import { createRecord, getAnalyticsOverview, markFiled } from '../../server/db'
import { createTestDb } from '../helpers/d1'

const MIGRATIONS = [
  'migrations/0001_create_records.sql',
  'migrations/0002_create_filings.sql',
  'migrations/0003_create_profile_and_bank_accounts.sql',
  'migrations/0004_create_clients.sql',
  'migrations/0005_create_invoices.sql',
  'migrations/0006_add_record_invoice_link.sql',
]

describe('getAnalyticsOverview', () => {
  it('returns clean zeroed thresholds, reserve, and null FX on an empty database', async () => {
    const db = createTestDb(MIGRATIONS)
    const overview = await getAnalyticsOverview(db, { today: '2026-11-25' })

    expect(overview.selectedYear).toBe(2026)
    expect(overview.availableYears).toEqual([2026])
    expect(overview.thresholds.sbs500k).toEqual({
      usedGel: '0',
      limitGel: '500000',
      remainingGel: '500000',
      percentUsed: '0',
      severity: 'normal',
      windowStart: '2026-01-01',
      windowEnd: '2026-12-31',
    })
    expect(overview.thresholds.vat100k).toEqual({
      usedGel: '0',
      limitGel: '100000',
      remainingGel: '100000',
      percentUsed: '0',
      severity: 'normal',
      windowStart: '2025-12-01',
      windowEnd: '2026-11-25',
    })
    expect(overview.taxReserve.totalReserveGel).toBe('0')
    expect(overview.taxReserve.items).toEqual([])
    expect(overview.rolling12m.fx).toEqual({ usd: null, eur: null })
    expect(overview.rolling12m.months).toHaveLength(12)
  })

  it('distinguishes calendar-year 500k SBS turnover from rolling 12-month 100k VAT turnover', async () => {
    const db = createTestDb(MIGRATIONS)

    // December 2025: inside rolling 12m (2025-12..2026-11), outside 2026 SBS calendar year
    await createRecord(db, {
      id: '11111111-1111-4111-8111-000000000001',
      date: '2025-12-15',
      amount: '10000',
      currency: 'USD',
      rate: '2.8',
      rateValidFrom: '2025-12-15T00:00:00.000Z',
      gelAmount: '28000',
      notes: 'Dec 2025 retainer',
      invoiceId: null,
      createdAt: '2025-12-15T10:00:00.000Z',
      attachments: [],
    })

    // October 2026: inside both 2026 SBS and rolling 12m
    await createRecord(db, {
      id: '11111111-1111-4111-8111-000000000002',
      date: '2026-10-10',
      amount: '20000',
      currency: 'USD',
      rate: '2.7',
      rateValidFrom: '2026-10-10T00:00:00.000Z',
      gelAmount: '54000',
      notes: 'Oct 2026 retainer',
      invoiceId: null,
      createdAt: '2026-10-10T10:00:00.000Z',
      attachments: [],
    })

    // November 2026: accruing current month
    await createRecord(db, {
      id: '11111111-1111-4111-8111-000000000003',
      date: '2026-11-20',
      amount: '1000',
      currency: 'EUR',
      rate: '2.95',
      rateValidFrom: '2026-11-20T00:00:00.000Z',
      gelAmount: '2950',
      notes: 'Nov EUR consulting',
      invoiceId: null,
      createdAt: '2026-11-20T10:00:00.000Z',
      attachments: [],
    })

    // Mark Dec 2025 filed, leave Oct 2026 unfiled (overdue as of 2026-11-25)
    await markFiled(db, '2025-12')

    const overview = await getAnalyticsOverview(db, { today: '2026-11-25' })

    // 2026 SBS: 54,000 + 2,950 = 56,950 GEL (11.39% of 500,000)
    expect(overview.thresholds.sbs500k.usedGel).toBe('56950')
    expect(overview.thresholds.sbs500k.remainingGel).toBe('443050')
    expect(overview.thresholds.sbs500k.percentUsed).toBe('11.39')
    expect(overview.thresholds.sbs500k.severity).toBe('normal')

    // Rolling 12m VAT: 28,000 + 54,000 + 2,950 = 84,950 GEL (84.95% of 100,000 -> warning!)
    expect(overview.thresholds.vat100k.usedGel).toBe('84950')
    expect(overview.thresholds.vat100k.remainingGel).toBe('15050')
    expect(overview.thresholds.vat100k.percentUsed).toBe('84.95')
    expect(overview.thresholds.vat100k.severity).toBe('warning')

    // Tax reserve: Oct 2026 (540 GEL overdue) + Nov 2026 (29.5 GEL accruing) = 569.5 GEL
    expect(overview.taxReserve.unfiledClosedGel).toBe('540')
    expect(overview.taxReserve.accruingCurrentMonthGel).toBe('29.5')
    expect(overview.taxReserve.totalReserveGel).toBe('569.5')
    expect(overview.taxReserve.items).toEqual([
      { period: '2026-10', turnoverGel: '54000', taxDueGel: '540', state: 'overdue' },
      { period: '2026-11', turnoverGel: '2950', taxDueGel: '29.5', state: 'accruing' },
    ])

    // Weighted USD FX: (28000 + 54000) / (10000 + 20000) = 82000 / 30000 = 2.7333
    expect(overview.rolling12m.fx.usd).toEqual({
      weightedAvgRate: '2.7333',
      minRate: '2.7',
      maxRate: '2.8',
      latestRate: '2.7',
    })
    expect(overview.rolling12m.fx.eur).toEqual({
      weightedAvgRate: '2.95',
      minRate: '2.95',
      maxRate: '2.95',
      latestRate: '2.95',
    })
  })

  it('marks exceeded thresholds and clamps remaining GEL at zero', async () => {
    const db = createTestDb(MIGRATIONS)
    await createRecord(db, {
      id: '11111111-1111-4111-8111-000000000009',
      date: '2026-10-02',
      amount: '200000',
      currency: 'USD',
      rate: '2.7',
      rateValidFrom: '2026-10-02T00:00:00.000Z',
      gelAmount: '540000',
      notes: null,
      invoiceId: null,
      createdAt: '2026-10-02T10:00:00.000Z',
      attachments: [],
    })

    const overview = await getAnalyticsOverview(db, { today: '2026-10-10' })
    expect(overview.thresholds.sbs500k.severity).toBe('exceeded')
    expect(overview.thresholds.sbs500k.remainingGel).toBe('0')
    expect(overview.thresholds.sbs500k.percentUsed).toBe('108')
    expect(overview.thresholds.vat100k.severity).toBe('exceeded')
    expect(overview.thresholds.vat100k.remainingGel).toBe('0')
  })
})
