import { z } from 'zod/v4'
import { clientFieldsSchema } from './client'
import { profileInputSchema } from './profile'
import {
  currencySchema,
  nonNegativeDecimalSchema,
  positiveDecimalSchema,
  recordDateSchema,
} from './record'

export const invoiceStatusSchema = z.enum(['draft', 'issued', 'paid', 'void'])

export const invoiceItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, 'Every item needs a title.').max(200),
  description: z.string().trim().max(1000).nullable(),
  amount: positiveDecimalSchema,
})

/**
 * The three snapshots the document renders. They are copies, not joins: an
 * issued invoice must keep printing what it printed the day it was issued, even
 * after the profile, the bank account or the client have moved on.
 */
export const issuerSnapshotSchema = profileInputSchema

export const bankSnapshotSchema = z.object({
  beneficiary: z.string(),
  bankName: z.string(),
  iban: z.string(),
  swift: z.string(),
})

/** The client's own fields, copied at creation and frozen at issue. */
export const clientSnapshotSchema = clientFieldsSchema

/** Everything the printed document needs, and nothing else. */
export const invoiceDocumentSchema = z.object({
  number: z.string().nullable(),
  status: invoiceStatusSchema,
  issueDate: recordDateSchema,
  dueDate: recordDateSchema,
  currency: currencySchema,
  total: nonNegativeDecimalSchema,
  items: z.array(invoiceItemSchema),
  issuer: issuerSnapshotSchema,
  bank: bankSnapshotSchema,
  client: clientSnapshotSchema,
})

/** What the editor sends. Everything else about an invoice is derived here. */
export const invoiceInputSchema = z
  .object({
    clientId: z.string().uuid('Choose a client.'),
    bankAccountId: z.string().uuid('Choose a bank account.'),
    currency: currencySchema,
    issueDate: recordDateSchema,
    dueDate: recordDateSchema,
    // A draft is allowed to be empty; issuing is what demands at least one item.
    items: z.array(invoiceItemSchema),
  })
  .refine(
    (value) => value.dueDate >= value.issueDate,
    // ISO dates compare correctly as strings, which is most of why they are stored that way.
    { message: 'The due date cannot fall before the issue date.', path: ['dueDate'] },
  )

/** The stored invoice: the document, plus everything only the app cares about. */
export const invoiceSchema = invoiceDocumentSchema.extend({
  id: z.string().uuid(),
  seq: z.number().int().positive().nullable(),
  clientId: z.string().uuid().nullable(),
  bankAccountId: z.string().uuid().nullable(),
  issuedAt: z.string().datetime().nullable(),
  paidAt: z.string().datetime().nullable(),
  voidReason: z.string().nullable(),
  paidAmount: positiveDecimalSchema.nullable(),
  paidCurrency: currencySchema.nullable(),
  recordId: z.string().uuid().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const invoiceVoidSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((value) => value || null),
})

/**
 * What actually landed, which is rarely the invoice total: wire fees and the
 * spread come off on the way. The ledger records the money, not the billing.
 */
export const invoicePaySchema = z.object({
  amountReceived: positiveDecimalSchema,
  currency: currencySchema,
  // The rate is the one published for the day the money arrived, so the date is
  // asked for rather than assumed.
  date: recordDateSchema,
})

export const invoiceListQuerySchema = z.object({
  status: invoiceStatusSchema.optional(),
  clientId: z.string().uuid().optional(),
  /** Matched against the number, the client on the invoice, and the total. */
  search: z.string().trim().max(200).optional(),
})

export type InvoiceStatus = z.infer<typeof invoiceStatusSchema>
export type InvoiceInput = z.infer<typeof invoiceInputSchema>
export type Invoice = z.infer<typeof invoiceSchema>
export type InvoiceItem = z.infer<typeof invoiceItemSchema>
export type IssuerSnapshot = z.infer<typeof issuerSnapshotSchema>
export type BankSnapshot = z.infer<typeof bankSnapshotSchema>
export type ClientSnapshot = z.infer<typeof clientSnapshotSchema>
export type InvoiceDocument = z.infer<typeof invoiceDocumentSchema>
