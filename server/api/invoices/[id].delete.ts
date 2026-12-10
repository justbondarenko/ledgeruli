import { deleteInvoice, getInvoice } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedInvoiceId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedInvoiceId(event)
  const db = requireDb(event)

  const existing = await getInvoice(db, id)
  if (!existing) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  if (!(await deleteInvoice(db, id)))
    throw apiError(409, 'INVOICE_LOCKED', 'Only a draft can be deleted.')

  return { ok: true }
})
