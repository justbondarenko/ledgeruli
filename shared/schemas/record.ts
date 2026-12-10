import { z } from 'zod/v4'

function isCalendarDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(year!, month! - 1, day!))

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  )
}

export const recordDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format.')
  .refine(isCalendarDate, 'Enter a valid calendar date.')

export const currencySchema = z.enum(['USD', 'EUR'])

export const positiveDecimalSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,12})?$/, 'Enter a valid amount greater than zero.')
  .refine(
    (value) => BigInt(value.replace('.', '')) > BigInt(0),
    'Amount must be greater than zero.',
  )

export const nonNegativeDecimalSchema = z
  .string()
  .regex(/^(?:0|[1-9]\d*)(?:\.\d+)?$/, 'Expected a non-negative decimal value.')

export const recordInputSchema = z.object({
  date: recordDateSchema,
  amount: positiveDecimalSchema,
  currency: currencySchema,
  notes: z.string().trim().max(1000, 'Notes must be 1,000 characters or fewer.').optional(),
})

export const recordUpdateSchema = recordInputSchema
  .partial()
  .extend({ notes: z.string().trim().max(1000).nullable().optional() })
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update.')

export const attachmentSchema = z.object({
  id: z.string().uuid(),
  filename: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
})

export const recordSchema = z.object({
  id: z.string().uuid(),
  date: recordDateSchema,
  amount: positiveDecimalSchema,
  currency: currencySchema,
  rate: positiveDecimalSchema,
  rateValidFrom: z.string().datetime(),
  gelAmount: nonNegativeDecimalSchema,
  notes: z.string().nullable(),
  attachments: z.array(attachmentSchema),
  /**
   * Set only when the record was created by marking an invoice paid. A payment
   * for an invoice raised elsewhere is an ordinary record with nothing here.
   */
  invoiceId: z.string().uuid().nullable(),
  /** Joined for the link's label; the record itself stores only the id. */
  invoiceNumber: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const monthQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/, 'Use a period in YYYY-MM or YYYY format.')
    .optional(),
})

export const rateQuerySchema = z.object({
  date: recordDateSchema,
  currency: currencySchema,
})

export const rateSchema = z.object({
  currency: currencySchema,
  date: recordDateSchema,
  rate: positiveDecimalSchema,
  validFromDate: z.string().datetime(),
})

export type Currency = z.infer<typeof currencySchema>
export type RecordInput = z.infer<typeof recordInputSchema>
export type RecordUpdate = z.infer<typeof recordUpdateSchema>
export type LedgerRecord = z.infer<typeof recordSchema>
export type Attachment = z.infer<typeof attachmentSchema>
export type RateResult = z.infer<typeof rateSchema>
