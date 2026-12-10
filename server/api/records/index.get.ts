import { paginationQuerySchema } from '#shared/schemas/pagination'
import { monthQuerySchema } from '#shared/schemas/record'
import { listRecords } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = monthQuerySchema.merge(paginationQuerySchema).safeParse(getQuery(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The records query is invalid.', parsed.error)

  return await listRecords(requireDb(event), parsed.data)
})
