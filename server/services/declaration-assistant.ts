import {
  declarationAssistantSchema,
  type DeclarationRecordCheck,
  type DeclarationVerificationIssue,
} from '#shared/schemas/declaration-assistant'
import type { RateResult } from '#shared/schemas/record'
import { addDecimals, decimalsEqual, multiplyDecimals } from '#shared/utils/decimal'
import { listDeclarationRecords } from '../db/declarations'
import type { D1Database } from '../utils/bindings'
import { fetchNbgRate } from './nbg'

type RateFetcher = (date: string, currency: 'USD' | 'EUR') => Promise<RateResult>

export async function prepareDeclaration(
  db: D1Database,
  month: string,
  rateFetcher: RateFetcher = fetchNbgRate,
) {
  const yearRecords = await listDeclarationRecords(db, month)
  const monthRecords = yearRecords.filter((record) => record.date.startsWith(month))
  const keys = [...new Set(monthRecords.map((record) => `${record.date}:${record.currency}`))]

  const freshRates = new Map<string, { result?: RateResult; error?: string }>()
  await Promise.all(
    keys.map(async (key) => {
      const [date, currency] = key.split(':') as [string, 'USD' | 'EUR']
      try {
        freshRates.set(key, { result: await rateFetcher(date, currency) })
      } catch (error) {
        freshRates.set(key, {
          error: error instanceof Error ? error.message : 'The NBG rate could not be checked.',
        })
      }
    }),
  )

  const records = monthRecords.map<DeclarationRecordCheck>((record) => {
    const fresh = freshRates.get(`${record.date}:${record.currency}`)
    if (!fresh?.result) {
      return {
        id: record.id,
        date: record.date,
        amount: record.amount,
        currency: record.currency,
        storedRate: record.rate,
        storedRateValidFrom: record.rateValidFrom,
        storedGelAmount: record.gelAmount,
        freshRate: null,
        freshRateValidFrom: null,
        freshGelAmount: null,
        status: 'unavailable',
        issues: [],
        error: fresh?.error ?? 'The NBG rate could not be checked.',
      }
    }

    const result = fresh.result
    const freshGelAmount = multiplyDecimals(record.amount, result.rate)
    const issues: DeclarationVerificationIssue[] = []
    if (!decimalsEqual(record.rate, result.rate)) issues.push('rate_changed')
    if (record.rateValidFrom !== result.validFromDate) issues.push('valid_from_changed')
    if (
      !decimalsEqual(record.gelAmount, multiplyDecimals(record.amount, record.rate)) ||
      !decimalsEqual(record.gelAmount, freshGelAmount)
    ) {
      issues.push('conversion_mismatch')
    }

    return {
      id: record.id,
      date: record.date,
      amount: record.amount,
      currency: record.currency,
      storedRate: record.rate,
      storedRateValidFrom: record.rateValidFrom,
      storedGelAmount: record.gelAmount,
      freshRate: result.rate,
      freshRateValidFrom: result.validFromDate,
      freshGelAmount,
      status: issues.length > 0 ? 'mismatch' : 'verified',
      issues,
      error: null,
    }
  })

  const monthlyGel = monthRecords.reduce(
    (total, record) => addDecimals(total, record.gelAmount),
    '0',
  )
  const yearToDateGel = yearRecords.reduce(
    (total, record) => addDecimals(total, record.gelAmount),
    '0',
  )
  const taxDueGel = multiplyDecimals(monthlyGel, '0.01')
  const mismatchCount = records.filter((record) => record.status === 'mismatch').length
  const unavailableCount = records.filter((record) => record.status === 'unavailable').length
  const verifiedCount = records.filter((record) => record.status === 'verified').length

  const status =
    records.length === 0
      ? 'empty'
      : mismatchCount > 0
        ? 'mismatch'
        : unavailableCount > 0
          ? 'unavailable'
          : 'verified'

  return declarationAssistantSchema.parse({
    month,
    checkedAt: new Date().toISOString(),
    records,
    verification: { status, verifiedCount, mismatchCount, unavailableCount },
    totals: { monthlyGel, yearToDateGel, taxDueGel },
    fields: {
      field15: yearToDateGel,
      field18: '0',
      field19: '0',
      field20: monthlyGel,
      field21: '0',
      field25: '0',
      expectedField26: taxDueGel,
    },
  })
}
