import { deleteRecord, getInvoice, unpayInvoice } from '../../../db'
import { apiError } from '../../../utils/api'
import { requireDb } from '../../../utils/bindings'
import { validatedInvoiceId } from '../../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedInvoiceId(event)
  const db = requireDb(event)

  const invoice = await getInvoice(db, id)
  if (!invoice) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  if (invoice.status !== 'paid') {
    throw apiError(409, 'INVOICE_NOT_PAID', 'This invoice is not marked paid.')
  }

  // The record goes with the payment: it was created by marking this invoice
  // paid, and it would otherwise count towards a declaration twice.
  const recordId = invoice.recordId
  const reverted = await unpayInvoice(db, id)
  if (!reverted) throw apiError(409, 'INVOICE_NOT_PAID', 'This invoice is not marked paid.')
  if (recordId) await deleteRecord(db, recordId)

  return reverted
})
