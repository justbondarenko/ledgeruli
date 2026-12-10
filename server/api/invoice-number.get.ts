// Outside /api/invoices on purpose: a sibling of `/api/invoices/:id` would
// make that pattern ambiguous, for the typed routes and for a reader.
import { nextInvoiceNumber } from '../db'
import { requireDb } from '../utils/bindings'

export default defineEventHandler(async (event) => {
  return await nextInvoiceNumber(requireDb(event))
})
