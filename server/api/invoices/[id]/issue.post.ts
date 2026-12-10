import { canTransition } from '#shared/utils/invoice'
import { getInvoice, issueInvoice } from '../../../db'
import { apiError } from '../../../utils/api'
import { requireDb } from '../../../utils/bindings'
import { resolveSnapshots } from '../../../utils/snapshots'
import { validatedInvoiceId } from '../../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedInvoiceId(event)
  const db = requireDb(event)

  const invoice = await getInvoice(db, id)
  if (!invoice) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  if (!canTransition(invoice.status, 'issued')) {
    throw apiError(409, 'INVOICE_NOT_DRAFT', 'Only a draft can be issued.')
  }
  // A document with no lines is not an invoice, whatever the status column says.
  if (invoice.items.length === 0) {
    throw apiError(422, 'INVOICE_EMPTY', 'Add at least one item before issuing.')
  }
  if (!invoice.clientId || !invoice.bankAccountId) {
    throw apiError(422, 'INVOICE_INCOMPLETE', 'The client or bank account no longer exists.')
  }

  // Re-read rather than trusting what the draft last stored: this is the copy
  // the client will hold, and it is frozen from here on.
  const snapshots = await resolveSnapshots(db, invoice.clientId, invoice.bankAccountId)

  const result = await issueInvoice(db, id, snapshots)
  if (!result.ok) throw apiError(409, 'INVOICE_NOT_DRAFT', 'Only a draft can be issued.')
  return result.invoice
})
