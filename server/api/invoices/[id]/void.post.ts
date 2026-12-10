import { invoiceVoidSchema } from '#shared/schemas/invoice'
import { canTransition } from '#shared/utils/invoice'
import { getInvoice, voidInvoice } from '../../../db'
import { apiError } from '../../../utils/api'
import { requireDb } from '../../../utils/bindings'
import { validatedInvoiceId } from '../../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedInvoiceId(event)
  const parsed = invoiceVoidSchema.safeParse((await readBody(event)) ?? {})
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The void request is invalid.', parsed.error)

  const db = requireDb(event)
  const invoice = await getInvoice(db, id)
  if (!invoice) throw apiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.')
  if (!canTransition(invoice.status, 'void')) {
    // A paid invoice is settled money; unpay it first if it was a mistake.
    throw apiError(409, 'INVOICE_NOT_VOIDABLE', `A ${invoice.status} invoice cannot be voided.`)
  }

  const voided = await voidInvoice(db, id, parsed.data.reason)
  if (!voided) throw apiError(409, 'INVOICE_NOT_VOIDABLE', 'This invoice cannot be voided.')
  return voided
})
