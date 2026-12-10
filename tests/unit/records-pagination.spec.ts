// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { D1Database } from '../../server/utils/bindings'
import { createRecord, listRecordMonths, listRecords } from '../../server/db/records'
import { createTestDb } from '../helpers/d1'

const MIGRATIONS = [
  'migrations/0001_create_records.sql',
  'migrations/0005_create_invoices.sql',
  'migrations/0006_add_record_invoice_link.sql',
]

async function record(
  db: D1Database,
  date: string,
  amount: string,
  currency: 'USD' | 'EUR' = 'USD',
) {
  await createRecord(db, {
    id: crypto.randomUUID(),
    date,
    amount,
    currency,
    rate: '2',
    rateValidFrom: `${date}T00:00:00.000Z`,
    gelAmount: String(Number(amount) * 2),
    notes: null,
    invoiceId: null,
    createdAt: new Date().toISOString(),
    attachments: [],
  })
}

describe('ledger pagination', () => {
  let db: D1Database

  beforeEach(async () => {
    db = createTestDb(MIGRATIONS)
    for (const day of ['01', '02', '03', '04', '05']) await record(db, `2026-09-${day}`, '100')
    await record(db, '2026-08-20', '50')
  })

  it('returns one page at a time, newest first, with the full count', async () => {
    const first = await listRecords(db, { page: 1, perPage: 2 })
    const second = await listRecords(db, { page: 2, perPage: 2 })

    expect(first.items.map((row) => row.date)).toEqual(['2026-09-05', '2026-09-04'])
    expect(second.items.map((row) => row.date)).toEqual(['2026-09-03', '2026-09-02'])
    expect(first.total).toBe(6)
  })

  it('totals the whole period, not the page', async () => {
    const page = await listRecords(db, { page: 1, perPage: 2 })

    // Five September records at 100 plus one August at 50, all at a rate of 2 —
    // a page of two would say 200, which is what a declaration must not read.
    expect(page.items).toHaveLength(2)
    expect(page.totals.totalUsd).toBe('550')
    expect(page.totals.totalGel).toBe('1100')
  })

  it('narrows the count and the totals to the filtered month', async () => {
    const september = await listRecords(db, { page: 1, perPage: 10, month: '2026-09' })

    expect(september.total).toBe(5)
    expect(september.totals.totalUsd).toBe('500')
  })

  it('keeps the currencies apart in the totals', async () => {
    await record(db, '2026-09-06', '30', 'EUR')

    const totals = (await listRecords(db, { page: 1, perPage: 1 })).totals

    expect(totals).toMatchObject({ totalUsd: '550', totalEur: '30', hasEur: true })
  })

  it('lists the months that have anything in them, newest first', async () => {
    expect(await listRecordMonths(db)).toEqual(['2026-09', '2026-08'])
  })
})
