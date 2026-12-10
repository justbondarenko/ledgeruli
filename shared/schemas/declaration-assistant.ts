import { z } from 'zod/v4'
import {
  currencySchema,
  nonNegativeDecimalSchema,
  positiveDecimalSchema,
  recordDateSchema,
} from './record'
import { reportMonthSchema } from './report'

export const declarationVerificationIssueSchema = z.enum([
  'rate_changed',
  'valid_from_changed',
  'conversion_mismatch',
])

export const declarationRecordCheckSchema = z.object({
  id: z.string().uuid(),
  date: recordDateSchema,
  amount: positiveDecimalSchema,
  currency: currencySchema,
  storedRate: positiveDecimalSchema,
  storedRateValidFrom: z.string().datetime(),
  storedGelAmount: nonNegativeDecimalSchema,
  freshRate: positiveDecimalSchema.nullable(),
  freshRateValidFrom: z.string().datetime().nullable(),
  freshGelAmount: nonNegativeDecimalSchema.nullable(),
  status: z.enum(['verified', 'mismatch', 'unavailable']),
  issues: z.array(declarationVerificationIssueSchema),
  error: z.string().nullable(),
})

export const declarationAssistantSchema = z.object({
  month: reportMonthSchema,
  checkedAt: z.string().datetime(),
  records: z.array(declarationRecordCheckSchema),
  verification: z.object({
    status: z.enum(['verified', 'mismatch', 'unavailable', 'empty']),
    verifiedCount: z.number().int().nonnegative(),
    mismatchCount: z.number().int().nonnegative(),
    unavailableCount: z.number().int().nonnegative(),
  }),
  totals: z.object({
    monthlyGel: nonNegativeDecimalSchema,
    yearToDateGel: nonNegativeDecimalSchema,
    taxDueGel: nonNegativeDecimalSchema,
  }),
  fields: z.object({
    field15: nonNegativeDecimalSchema,
    field18: nonNegativeDecimalSchema,
    field19: nonNegativeDecimalSchema,
    field20: nonNegativeDecimalSchema,
    field21: nonNegativeDecimalSchema,
    field25: nonNegativeDecimalSchema,
    expectedField26: nonNegativeDecimalSchema,
  }),
})

export type DeclarationAssistantResult = z.infer<typeof declarationAssistantSchema>
export type DeclarationRecordCheck = z.infer<typeof declarationRecordCheckSchema>
export type DeclarationVerificationIssue = z.infer<typeof declarationVerificationIssueSchema>
