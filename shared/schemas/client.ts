import { z } from 'zod/v4'
import { optionalEmail, optionalText, requiredText } from './fields'

/**
 * What an invoice prints under "Bill to". The invoice copies these fields onto
 * itself, so this shape is also the client snapshot in `invoice.ts`.
 */
export const clientFieldsSchema = z.object({
  // The only thing an invoice cannot be addressed without. Everything else is
  // the client's business, not ours.
  legalName: requiredText('Legal name'),
  addressLine1: optionalText,
  addressLine2: optionalText,
  city: optionalText,
  postalCode: optionalText,
  country: optionalText,
  phone: optionalText,
  email: optionalEmail,
  taxId: optionalText,
})

export const clientInputSchema = clientFieldsSchema

/**
 * An update carries every field, not a subset. These fields transform blank to
 * null, which makes "not mentioned" and "cleared" identical after parsing — so a
 * partial update could never empty a field it had once filled. The dialog sends
 * the whole form anyway.
 */
export const clientUpdateSchema = clientFieldsSchema

export const clientSchema = clientFieldsSchema.extend({
  id: z.string().uuid(),
  /** Set once the client is retired from the picker but kept for old invoices. */
  archivedAt: z.string().datetime().nullable(),
  invoiceCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const clientListQuerySchema = z.object({
  /** Matched against the name, the tax ID and the email. */
  search: z.string().trim().max(200).optional(),
  includeArchived: z
    .union([z.boolean(), z.literal('true'), z.literal('false'), z.literal('')])
    .optional()
    .transform((value) => value === true || value === 'true'),
})

export const clientArchiveSchema = z.object({ archived: z.boolean() })

export type ClientFields = z.infer<typeof clientFieldsSchema>
export type ClientInput = z.infer<typeof clientInputSchema>
export type ClientUpdate = z.infer<typeof clientUpdateSchema>
export type Client = z.infer<typeof clientSchema>
