// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { prepareDeclaration } from '../../server/services/declaration-assistant'
import { createTestDb } from '../helpers/d1'

const migration = 'migrations/0001_create_records.sql'

async function insertRecord(
  db: ReturnType<typeof createTestDb>,
  values: { date: string; amount: string; currency: 'USD' | 'EUR'; rate: string; gel: string },
) {
  const id = crypto.randomUUID()
  await db
    .prepare(
      `INSERT INTO records
        (id, date, amount, currency, rate, rate_valid_from, gel_amount, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
    )
    .bind(
      id,
      values.date,
      values.amount,
      values.currency,
      values.rate,
      `${values.date}T00:00:00.000Z`,
      values.gel,
      `${values.date}T12:00:00.000Z`,
      `${values.date}T12:00:00.000Z`,
    )
    .run()
  return id
}

describe('declaration assistant', () => {
  it('rechecks monthly records and builds cumulative declaration fields', async () => {
    const db = createTestDb([migration])
    await insertRecord(db, {
      date: '2026-01-10',
      amount: '100',
      currency: 'USD',
      rate: '1',
      gel: '100',
    })
    await insertRecord(db, {
      date: '2026-09-10',
      amount: '100',
      currency: 'USD',
      rate: '2.7',
      gel: '270',
    })
    await insertRecord(db, {
      date: '2026-09-12',
      amount: '50',
      currency: 'EUR',
      rate: '3',
      gel: '150',
    })

    const rateFetcher = vi.fn(async (date: string, currency: 'USD' | 'EUR') => ({
      date,
      currency,
      rate: currency === 'USD' ? '2.7000' : '3.0',
      validFromDate: `${date}T00:00:00.000Z`,
    }))

    const result = await prepareDeclaration(db, '2026-09', rateFetcher)

    expect(rateFetcher).toHaveBeenCalledTimes(2)
    expect(result.verification.status).toBe('verified')
    expect(result.records).toHaveLength(2)
    expect(result.totals).toEqual({
      monthlyGel: '420',
      yearToDateGel: '520',
      taxDueGel: '4.2',
    })
    expect(result.fields).toEqual({
      field15: '520',
      field18: '0',
      field19: '0',
      field20: '420',
      field21: '0',
      field25: '0',
      expectedField26: '4.2',
    })
  })

  it('flags a changed rate and conversion before values can be used', async () => {
    const db = createTestDb([migration])
    await insertRecord(db, {
      date: '2026-09-10',
      amount: '100',
      currency: 'USD',
      rate: '2.7',
      gel: '270',
    })

    const result = await prepareDeclaration(db, '2026-09', async (date, currency) => ({
      date,
      currency,
      rate: '2.8',
      validFromDate: `${date}T00:00:00.000Z`,
    }))

    expect(result.verification.status).toBe('mismatch')
    expect(result.records[0]).toMatchObject({
      status: 'mismatch',
      freshGelAmount: '280',
      issues: ['rate_changed', 'conversion_mismatch'],
    })
  })

  it('keeps zero-income declarations usable', async () => {
    const db = createTestDb([migration])
    const rateFetcher = vi.fn()

    const result = await prepareDeclaration(db, '2026-09', rateFetcher)

    expect(rateFetcher).not.toHaveBeenCalled()
    expect(result.verification.status).toBe('empty')
    expect(result.fields.field15).toBe('0')
    expect(result.fields.field20).toBe('0')
  })

  it('reports an unavailable NBG check without failing the whole response', async () => {
    const db = createTestDb([migration])
    await insertRecord(db, {
      date: '2026-09-10',
      amount: '100',
      currency: 'USD',
      rate: '2.7',
      gel: '270',
    })

    const result = await prepareDeclaration(db, '2026-09', async () => {
      throw new Error('NBG is temporarily unavailable.')
    })

    expect(result.verification.status).toBe('unavailable')
    expect(result.records[0]).toMatchObject({
      status: 'unavailable',
      error: 'NBG is temporarily unavailable.',
    })
  })
})
