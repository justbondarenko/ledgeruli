import type {
  AnalyticsMonthBucket,
  AnalyticsResponse,
  FxSummary,
  TaxReserveItem,
  TaxReserveState,
  ThresholdSeverity,
  ThresholdStatus,
} from '#shared/schemas/analytics'
import {
  analyticsResponseSchema,
  LOCAL_VAT_LIMIT_GEL,
  SBS_TURNOVER_LIMIT_GEL,
} from '#shared/schemas/analytics'
import type { Currency } from '#shared/schemas/record'
import { ALL_MONTHS, nextMonth, rollingMonths } from '#shared/utils/dates'
import {
  addDecimals,
  compareDecimals,
  divideDecimals,
  multiplyDecimals,
  subtractDecimalsClamped,
} from '#shared/utils/decimal'
import { declarationWindow } from '#shared/utils/declaration'
import type { D1Database } from '../utils/bindings'
import { listFilings } from './filings'

interface AnalyticsRecordRow {
  date: string
  amount: string
  currency: Currency
  rate: string
  gel_amount: string
}

interface MonthAccumulator {
  transactionCount: number
  totalGel: string
  totalUsd: string
  totalEur: string
  usdGel: string
  eurGel: string
}

interface FxAccumulator {
  count: number
  amountSum: string
  gelSum: string
  minRate: string | null
  maxRate: string | null
  latestRate: string | null
}

function emptyMonthAccumulator(): MonthAccumulator {
  return {
    transactionCount: 0,
    totalGel: '0',
    totalUsd: '0',
    totalEur: '0',
    usdGel: '0',
    eurGel: '0',
  }
}

function emptyFxAccumulator(): FxAccumulator {
  return {
    count: 0,
    amountSum: '0',
    gelSum: '0',
    minRate: null,
    maxRate: null,
    latestRate: null,
  }
}

function addFxObservation(acc: FxAccumulator, amount: string, rate: string, gelAmount: string) {
  acc.count += 1
  acc.amountSum = addDecimals(acc.amountSum, amount)
  acc.gelSum = addDecimals(acc.gelSum, gelAmount)
  if (acc.minRate === null || compareDecimals(rate, acc.minRate) < 0) acc.minRate = rate
  if (acc.maxRate === null || compareDecimals(rate, acc.maxRate) > 0) acc.maxRate = rate
  acc.latestRate = rate
}

function finalizeFx(acc: FxAccumulator): FxSummary | null {
  if (acc.count === 0 || !acc.minRate || !acc.maxRate || !acc.latestRate) return null
  return {
    weightedAvgRate: divideDecimals(acc.gelSum, acc.amountSum, 4),
    minRate: acc.minRate,
    maxRate: acc.maxRate,
    latestRate: acc.latestRate,
  }
}

function buildThresholdStatus(
  usedGel: string,
  limitGel: string,
  windowStart: string,
  windowEnd: string,
): ThresholdStatus {
  const remainingGel = subtractDecimalsClamped(limitGel, usedGel)
  const percentUsed = divideDecimals(multiplyDecimals(usedGel, '100'), limitGel, 2)
  const warningFloor = multiplyDecimals(limitGel, '0.8')

  const severity: ThresholdSeverity =
    compareDecimals(usedGel, limitGel) >= 0
      ? 'exceeded'
      : compareDecimals(usedGel, warningFloor) >= 0
        ? 'warning'
        : 'normal'

  return {
    usedGel,
    limitGel,
    remainingGel,
    percentUsed,
    severity,
    windowStart,
    windowEnd,
  }
}

function toMonthBucket(
  month: string,
  acc: MonthAccumulator | undefined,
  filedSet: ReadonlySet<string>,
): AnalyticsMonthBucket {
  const data = acc ?? emptyMonthAccumulator()
  const hasUsd = compareDecimals(data.totalUsd, '0') > 0
  const hasEur = compareDecimals(data.totalEur, '0') > 0

  return {
    month,
    transactionCount: data.transactionCount,
    filed: filedSet.has(month),
    totalGel: data.totalGel,
    taxDueGel: multiplyDecimals(data.totalGel, '0.01'),
    totalUsd: data.totalUsd,
    totalEur: data.totalEur,
    effectiveUsdRate: hasUsd ? divideDecimals(data.usdGel, data.totalUsd, 4) : null,
    effectiveEurRate: hasEur ? divideDecimals(data.eurGel, data.totalEur, 4) : null,
  }
}

function reserveStateForPeriod(period: string, today: string): TaxReserveState {
  const currentMonth = today.slice(0, 7)
  if (period === currentMonth) return 'accruing'
  const window = declarationWindow(period)
  if (today > window.deadline) return 'overdue'
  if (today >= window.opens) return 'open'
  return 'upcoming'
}

export interface AnalyticsOverviewOptions {
  /** Current calendar date in Asia/Tbilisi (`YYYY-MM-DD`). */
  today: string
  /** Optional four-digit year for year-end breakdown; defaults to Tbilisi current year. */
  year?: number
}

export async function getAnalyticsOverview(
  db: D1Database,
  options: AnalyticsOverviewOptions,
): Promise<AnalyticsResponse> {
  const { today } = options
  const currentMonth = today.slice(0, 7)
  const currentYear = Number(today.slice(0, 4))
  const selectedYear = options.year ?? currentYear

  const [recordsResult, filings] = await Promise.all([
    db
      .prepare(
        `SELECT date, amount, currency, rate, gel_amount
         FROM records
         ORDER BY date ASC, created_at ASC`,
      )
      .all<AnalyticsRecordRow>(),
    listFilings(db),
  ])

  const rows = recordsResult.results ?? []
  const filedSet = new Set(filings.map((f) => f.period))

  const yearsSet = new Set<number>([currentYear, selectedYear])
  const byMonth = new Map<string, MonthAccumulator>()

  const months12m = rollingMonths(currentMonth, 12)
  const start12m = `${months12m[0]!}-01`
  const end12mExclusive = `${nextMonth(currentMonth)}-01`

  const usdFx12m = emptyFxAccumulator()
  const eurFx12m = emptyFxAccumulator()

  for (const row of rows) {
    const rowMonth = row.date.slice(0, 7)
    const rowYear = Number(row.date.slice(0, 4))
    yearsSet.add(rowYear)

    const acc = byMonth.get(rowMonth) ?? emptyMonthAccumulator()
    acc.transactionCount += 1
    acc.totalGel = addDecimals(acc.totalGel, row.gel_amount)
    if (row.currency === 'USD') {
      acc.totalUsd = addDecimals(acc.totalUsd, row.amount)
      acc.usdGel = addDecimals(acc.usdGel, row.gel_amount)
    } else if (row.currency === 'EUR') {
      acc.totalEur = addDecimals(acc.totalEur, row.amount)
      acc.eurGel = addDecimals(acc.eurGel, row.gel_amount)
    }
    byMonth.set(rowMonth, acc)

    if (row.date >= start12m && row.date < end12mExclusive) {
      if (row.currency === 'USD') {
        addFxObservation(usdFx12m, row.amount, row.rate, row.gel_amount)
      } else if (row.currency === 'EUR') {
        addFxObservation(eurFx12m, row.amount, row.rate, row.gel_amount)
      }
    }
  }

  const availableYears = [...yearsSet].sort((a, b) => b - a)

  // Selected calendar year summary & 500k SBS threshold
  const yearMonths = ALL_MONTHS.map((m) =>
    toMonthBucket(`${selectedYear}-${m.value}`, byMonth.get(`${selectedYear}-${m.value}`), filedSet),
  )
  let yearTotalGel = '0'
  let yearTotalUsd = '0'
  let yearTotalEur = '0'
  let yearTxCount = 0
  for (const bucket of yearMonths) {
    yearTxCount += bucket.transactionCount
    yearTotalGel = addDecimals(yearTotalGel, bucket.totalGel)
    yearTotalUsd = addDecimals(yearTotalUsd, bucket.totalUsd)
    yearTotalEur = addDecimals(yearTotalEur, bucket.totalEur)
  }

  const sbs500k = buildThresholdStatus(
    yearTotalGel,
    SBS_TURNOVER_LIMIT_GEL,
    `${selectedYear}-01-01`,
    `${selectedYear}-12-31`,
  )

  // Rolling 12-month summary & 100k local VAT watch
  const rollingBuckets = months12m.map((m) => toMonthBucket(m, byMonth.get(m), filedSet))
  let rollingTotalGel = '0'
  let rollingTotalUsd = '0'
  let rollingTotalEur = '0'
  let rollingTxCount = 0
  for (const bucket of rollingBuckets) {
    rollingTxCount += bucket.transactionCount
    rollingTotalGel = addDecimals(rollingTotalGel, bucket.totalGel)
    rollingTotalUsd = addDecimals(rollingTotalUsd, bucket.totalUsd)
    rollingTotalEur = addDecimals(rollingTotalEur, bucket.totalEur)
  }

  const vat100k = buildThresholdStatus(rollingTotalGel, LOCAL_VAT_LIMIT_GEL, start12m, today)

  // Tax reserve across all unfiled periods up through currentMonth
  const reserveItems: TaxReserveItem[] = []
  let unfiledClosedGel = '0'
  let accruingCurrentMonthGel = '0'

  const sortedRecordedMonths = [...byMonth.keys()].sort()
  for (const period of sortedRecordedMonths) {
    if (period > currentMonth || filedSet.has(period)) continue
    const acc = byMonth.get(period)!
    const taxDueGel = multiplyDecimals(acc.totalGel, '0.01')
    if (compareDecimals(taxDueGel, '0') <= 0) continue

    const state = reserveStateForPeriod(period, today)
    reserveItems.push({
      period,
      turnoverGel: acc.totalGel,
      taxDueGel,
      state,
    })

    if (state === 'accruing') {
      accruingCurrentMonthGel = addDecimals(accruingCurrentMonthGel, taxDueGel)
    } else {
      unfiledClosedGel = addDecimals(unfiledClosedGel, taxDueGel)
    }
  }

  const totalReserveGel = addDecimals(unfiledClosedGel, accruingCurrentMonthGel)

  return analyticsResponseSchema.parse({
    asOfDate: today,
    selectedYear,
    availableYears,
    thresholds: {
      sbs500k,
      vat100k,
    },
    taxReserve: {
      totalReserveGel,
      unfiledClosedGel,
      accruingCurrentMonthGel,
      items: reserveItems,
    },
    yearSummary: {
      year: selectedYear,
      transactionCount: yearTxCount,
      totalGel: yearTotalGel,
      taxGel: multiplyDecimals(yearTotalGel, '0.01'),
      totalUsd: yearTotalUsd,
      totalEur: yearTotalEur,
      hasEur: compareDecimals(yearTotalEur, '0') > 0,
      months: yearMonths,
    },
    rolling12m: {
      transactionCount: rollingTxCount,
      totalGel: rollingTotalGel,
      taxGel: multiplyDecimals(rollingTotalGel, '0.01'),
      totalUsd: rollingTotalUsd,
      totalEur: rollingTotalEur,
      hasEur: compareDecimals(rollingTotalEur, '0') > 0,
      months: rollingBuckets,
      fx: {
        usd: finalizeFx(usdFx12m),
        eur: finalizeFx(eurFx12m),
      },
    },
  })
}
