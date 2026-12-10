import { invoiceInputSchema } from '#shared/schemas/invoice'
import { getInvoice, updateInvoice } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { resolveSnapshots } from '../../utils/snapshots'
import { validatedInvoiceId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedInvoiceId(event)
  const parsed = invoiceInputSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The invoice is invalid.', parsed.error)

  const db = requireDb(event)
  const existing = await getInvoice(db, id)
  if (!existing) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  // The lock lives here, not only in the UI: an issued invoice is a document
  // someone already has a copy of.
  if (existing.status !== 'draft')
    throw apiError(409, 'INVOICE_LOCKED', 'An invoice can only be edited while it is a draft.')

  const snapshots = await resolveSnapshots(db, parsed.data.clientId, parsed.data.bankAccountId)
  const invoice = await updateInvoice(db, id, parsed.data, snapshots)
  if (!invoice)
    throw apiError(409, 'INVOICE_LOCKED', 'An invoice can only be edited while it is a draft.')
  return invoice
})
