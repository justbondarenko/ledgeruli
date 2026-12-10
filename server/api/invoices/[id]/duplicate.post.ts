import { dueDateDefault } from '#shared/utils/dates'
import { duplicateInvoice, getInvoice } from '../../../db'
import { apiError } from '../../../utils/api'
import { requireDb } from '../../../utils/bindings'
import { resolveSnapshots } from '../../../utils/snapshots'
import { validatedInvoiceId } from '../../../utils/validation'

export default defineEventHandler(async (event) => {
  const db = requireDb(event)
  const source = await getInvoice(db, validatedInvoiceId(event))
  if (!source) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  if (!source.clientId || !source.bankAccountId) {
    throw apiError(
      422,
      'INVOICE_INCOMPLETE',
      'The client or bank account this invoice used no longer exists.',
    )
  }

  // Today's dates, today's client details: a copy is a new draft, not a replay
  // of what the original happened to print.
  const snapshots = await resolveSnapshots(db, source.clientId, source.bankAccountId)
  const issueDate = new Date().toISOString().slice(0, 10)

  const copy = await duplicateInvoice(db, source, issueDate, dueDateDefault(issueDate), snapshots)
  setResponseStatus(event, 201)
  return copy
})
