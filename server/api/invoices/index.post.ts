import { invoiceInputSchema } from '#shared/schemas/invoice'
import { createInvoice } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { resolveSnapshots } from '../../utils/snapshots'

export default defineEventHandler(async (event) => {
  const parsed = invoiceInputSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The invoice is invalid.', parsed.error)

  const db = requireDb(event)
  const snapshots = await resolveSnapshots(db, parsed.data.clientId, parsed.data.bankAccountId)

  const invoice = await createInvoice(db, parsed.data, snapshots)
  setResponseStatus(event, 201)
  return invoice
})
