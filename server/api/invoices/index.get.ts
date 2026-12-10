import { invoiceListQuerySchema } from '#shared/schemas/invoice'
import { paginationQuerySchema } from '#shared/schemas/pagination'
import { listInvoices } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = invoiceListQuerySchema.merge(paginationQuerySchema).safeParse(getQuery(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The query is invalid.', parsed.error)

  return await listInvoices(requireDb(event), parsed.data)
})
