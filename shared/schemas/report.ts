import { z } from 'zod/v4'
import { nonNegativeDecimalSchema } from './record'

export const reportMonthSchema = z
  .string()
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])$/, 'Use a month in YYYY-MM format.')

export const monthlyReportSchema = z.object({
  month: reportMonthSchema,
  transactionCount: z.number().int().nonnegative(),
  totalUsd: nonNegativeDecimalSchema,
  totalEur: nonNegativeDecimalSchema.nullable(),
  totalGel: nonNegativeDecimalSchema,
  taxDueGel: nonNegativeDecimalSchema,
  hasEur: z.boolean(),
})

export type MonthlyReport = z.infer<typeof monthlyReportSchema>
