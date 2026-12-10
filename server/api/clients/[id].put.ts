import { clientUpdateSchema } from '#shared/schemas/client'
import { updateClient } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedClientId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedClientId(event)
  const parsed = clientUpdateSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The client is invalid.', parsed.error)

  const client = await updateClient(requireDb(event), id, parsed.data)
  if (!client) throw apiError(404, 'CLIENT_NOT_FOUND', 'Client not found.')
  return client
})
