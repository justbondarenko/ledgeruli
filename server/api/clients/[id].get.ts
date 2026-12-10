import { getClient } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedClientId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const client = await getClient(requireDb(event), validatedClientId(event))
  if (!client) throw apiError(404, 'CLIENT_NOT_FOUND', 'Client not found.')
  return client
})
