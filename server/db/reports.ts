import type { MonthlyReport } from '#shared/schemas/report'
import { monthlyReportSchema } from '#shared/schemas/report'
import { addDecimals, multiplyDecimals } from '#shared/utils/decimal'
import { nextMonth } from '#shared/utils/dates'
import type { D1Database } from '../utils/bindings'

interface AggregationRow {
  amount: string
  currency: string
  gel_amount: string
}

export { nextMonth }

export async function getMonthlyReport(db: D1Database, month: string): Promise<MonthlyReport> {
  const start = `${month}-01`
  const end = `${nextMonth(month)}-01`

  const statement = db
    .prepare(
      `SELECT amount, currency, gel_amount
       FROM records
       WHERE date >= ? AND date < ?`,
    )
    .bind(start, end)

  const result = await statement.all<AggregationRow>()
  const rows = result.results ?? []

  let totalGel = '0'
  let totalUsd = '0'
  let totalEur = '0'
  let hasEur = false

  for (const row of rows) {
    totalGel = addDecimals(totalGel, row.gel_amount)
    if (row.currency === 'USD') {
      totalUsd = addDecimals(totalUsd, row.amount)
    } else if (row.currency === 'EUR') {
      hasEur = true
      totalEur = addDecimals(totalEur, row.amount)
    }
  }

  const taxDueGel = multiplyDecimals(totalGel, '0.01')

  return monthlyReportSchema.parse({
    month,
    transactionCount: rows.length,
    totalUsd,
    totalEur: hasEur ? totalEur : null,
    totalGel,
    taxDueGel,
    hasEur,
  })
}
