import { clientListQuerySchema } from '#shared/schemas/client'
import { paginationQuerySchema } from '#shared/schemas/pagination'
import { listClients } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = clientListQuerySchema.merge(paginationQuerySchema).safeParse(getQuery(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The query is invalid.', parsed.error)

  return await listClients(requireDb(event), parsed.data)
})
