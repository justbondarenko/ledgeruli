import type { Currency } from '#shared/schemas/record'
import type { D1Database } from '../utils/bindings'
import { nextMonth } from './reports'

export interface DeclarationStoredRecord {
  id: string
  date: string
  amount: string
  currency: Currency
  rate: string
  rateValidFrom: string
  gelAmount: string
}

interface DeclarationRecordRow {
  id: string
  date: string
  amount: string
  currency: Currency
  rate: string
  rate_valid_from: string
  gel_amount: string
}

/** All records contributing to the selected month's cumulative declaration. */
export async function listDeclarationRecords(db: D1Database, month: string) {
  const year = month.slice(0, 4)
  const result = await db
    .prepare(
      `SELECT id, date, amount, currency, rate, rate_valid_from, gel_amount
       FROM records
       WHERE date >= ? AND date < ?
       ORDER BY date ASC, created_at ASC`,
    )
    .bind(`${year}-01-01`, `${nextMonth(month)}-01`)
    .all<DeclarationRecordRow>()

  return (result.results ?? []).map<DeclarationStoredRecord>((row) => ({
    id: row.id,
    date: row.date,
    amount: row.amount,
    currency: row.currency,
    rate: row.rate,
    rateValidFrom: row.rate_valid_from,
    gelAmount: row.gel_amount,
  }))
}
