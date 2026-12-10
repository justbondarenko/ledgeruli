import { z } from 'zod/v4'
import { MIN_YEAR } from '../utils/dates'
import { nonNegativeDecimalSchema, positiveDecimalSchema, recordDateSchema } from './record'
import { reportMonthSchema } from './report'

export const SBS_TURNOVER_LIMIT_GEL = '500000'
export const LOCAL_VAT_LIMIT_GEL = '100000'

export const thresholdSeveritySchema = z.enum(['normal', 'warning', 'exceeded'])

export const thresholdStatusSchema = z.object({
  usedGel: nonNegativeDecimalSchema,
  limitGel: positiveDecimalSchema,
  remainingGel: nonNegativeDecimalSchema,
  percentUsed: nonNegativeDecimalSchema,
  severity: thresholdSeveritySchema,
  windowStart: recordDateSchema,
  windowEnd: recordDateSchema,
})

export const taxReserveStateSchema = z.enum(['overdue', 'open', 'upcoming', 'accruing'])

export const taxReserveItemSchema = z.object({
  period: reportMonthSchema,
  turnoverGel: nonNegativeDecimalSchema,
  taxDueGel: nonNegativeDecimalSchema,
  state: taxReserveStateSchema,
})

export const taxReserveSchema = z.object({
  totalReserveGel: nonNegativeDecimalSchema,
  unfiledClosedGel: nonNegativeDecimalSchema,
  accruingCurrentMonthGel: nonNegativeDecimalSchema,
  items: z.array(taxReserveItemSchema),
})

export const analyticsMonthBucketSchema = z.object({
  month: reportMonthSchema,
  transactionCount: z.number().int().nonnegative(),
  filed: z.boolean(),
  totalGel: nonNegativeDecimalSchema,
  taxDueGel: nonNegativeDecimalSchema,
  totalUsd: nonNegativeDecimalSchema,
  totalEur: nonNegativeDecimalSchema,
  effectiveUsdRate: positiveDecimalSchema.nullable(),
  effectiveEurRate: positiveDecimalSchema.nullable(),
})

export const fxSummarySchema = z.object({
  weightedAvgRate: positiveDecimalSchema,
  minRate: positiveDecimalSchema,
  maxRate: positiveDecimalSchema,
  latestRate: positiveDecimalSchema,
})

export const analyticsQuerySchema = z.object({
  year: z.coerce
    .number()
    .int()
    .min(MIN_YEAR, `Year must be ${MIN_YEAR} or later.`)
    .max(2100, 'Enter a valid four-digit year.')
    .optional(),
})

export const analyticsResponseSchema = z.object({
  asOfDate: recordDateSchema,
  selectedYear: z.number().int(),
  availableYears: z.array(z.number().int()),
  thresholds: z.object({
    sbs500k: thresholdStatusSchema,
    vat100k: thresholdStatusSchema,
  }),
  taxReserve: taxReserveSchema,
  yearSummary: z.object({
    year: z.number().int(),
    transactionCount: z.number().int().nonnegative(),
    totalGel: nonNegativeDecimalSchema,
    taxGel: nonNegativeDecimalSchema,
    totalUsd: nonNegativeDecimalSchema,
    totalEur: nonNegativeDecimalSchema,
    hasEur: z.boolean(),
    months: z.array(analyticsMonthBucketSchema),
  }),
  rolling12m: z.object({
    transactionCount: z.number().int().nonnegative(),
    totalGel: nonNegativeDecimalSchema,
    taxGel: nonNegativeDecimalSchema,
    totalUsd: nonNegativeDecimalSchema,
    totalEur: nonNegativeDecimalSchema,
    hasEur: z.boolean(),
    months: z.array(analyticsMonthBucketSchema),
    fx: z.object({
      usd: fxSummarySchema.nullable(),
      eur: fxSummarySchema.nullable(),
    }),
  }),
})

export type ThresholdSeverity = z.infer<typeof thresholdSeveritySchema>
export type ThresholdStatus = z.infer<typeof thresholdStatusSchema>
export type TaxReserveState = z.infer<typeof taxReserveStateSchema>
export type TaxReserveItem = z.infer<typeof taxReserveItemSchema>
export type TaxReserve = z.infer<typeof taxReserveSchema>
export type AnalyticsMonthBucket = z.infer<typeof analyticsMonthBucketSchema>
export type FxSummary = z.infer<typeof fxSummarySchema>
export type AnalyticsResponse = z.infer<typeof analyticsResponseSchema>
