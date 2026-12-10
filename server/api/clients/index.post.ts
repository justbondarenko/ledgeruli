import { clientInputSchema } from '#shared/schemas/client'
import { createClient } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = clientInputSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The client is invalid.', parsed.error)

  const client = await createClient(requireDb(event), parsed.data)
  setResponseStatus(event, 201)
  return client
})
