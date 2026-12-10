import { getInvoice } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedInvoiceId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const invoice = await getInvoice(requireDb(event), validatedInvoiceId(event))
  if (!invoice) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  return invoice
})
