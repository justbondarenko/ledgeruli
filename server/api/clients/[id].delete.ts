import { deleteClient } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedClientId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const result = await deleteClient(requireDb(event), validatedClientId(event))

  if (result === 'not_found') throw apiError(404, 'CLIENT_NOT_FOUND', 'Client not found.')
  if (result !== 'deleted') {
    throw apiError(
      409,
      'CLIENT_IN_USE',
      `This client is on ${result.inUse} invoice${result.inUse === 1 ? '' : 's'}. Archive it instead.`,
    )
  }

  return { ok: true }
})
