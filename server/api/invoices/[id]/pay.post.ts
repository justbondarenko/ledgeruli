import { invoicePaySchema } from '#shared/schemas/invoice'
import type { LedgerRecord } from '#shared/schemas/record'
import { multiplyDecimals } from '#shared/utils/decimal'
import { canTransition } from '#shared/utils/invoice'
import { createRecord, deleteRecord, getInvoice, markInvoicePaid } from '../../../db'
import { fetchNbgRate, NbgRateError } from '../../../services/nbg'
import { apiError, nbgApiError } from '../../../utils/api'
import { requireDb } from '../../../utils/bindings'
import { validatedInvoiceId } from '../../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedInvoiceId(event)
  const parsed = invoicePaySchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The payment is invalid.', parsed.error)

  const db = requireDb(event)
  const invoice = await getInvoice(db, id)
  if (!invoice) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  if (!canTransition(invoice.status, 'paid')) {
    throw apiError(409, 'INVOICE_NOT_PAYABLE', `A ${invoice.status} invoice cannot be paid.`)
  }

  // The same rate path the record form uses; an invoice payment is an ordinary
  // record once it exists.
  let publishedRate
  try {
    publishedRate = await fetchNbgRate(parsed.data.date, parsed.data.currency)
  } catch (error) {
    if (error instanceof NbgRateError) throw nbgApiError(error)
    throw error
  }

  const recordId = crypto.randomUUID()
  const record: LedgerRecord = await createRecord(db, {
    id: recordId,
    date: parsed.data.date,
    amount: parsed.data.amountReceived,
    currency: parsed.data.currency,
    rate: publishedRate.rate,
    rateValidFrom: publishedRate.validFromDate,
    gelAmount: multiplyDecimals(parsed.data.amountReceived, publishedRate.rate),
    notes: `Invoice ${invoice.number}`,
    invoiceId: id,
    createdAt: new Date().toISOString(),
    attachments: [],
  })

  const paid = await markInvoicePaid(db, id, {
    recordId,
    amount: parsed.data.amountReceived,
    currency: parsed.data.currency,
  })

  // Lost the race to another payment: take the record back out rather than
  // leaving the ledger with money the invoice knows nothing about.
  if (!paid) {
    await deleteRecord(db, recordId)
    throw apiError(409, 'INVOICE_NOT_PAYABLE', 'This invoice is no longer awaiting payment.')
  }

  return { invoice: paid, record }
})
