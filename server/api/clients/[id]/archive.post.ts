import { clientArchiveSchema } from '#shared/schemas/client'
import { getClient, setClientArchived } from '../../../db'
import { apiError } from '../../../utils/api'
import { requireDb } from '../../../utils/bindings'
import { validatedClientId } from '../../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedClientId(event)
  const parsed = clientArchiveSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The archive request is invalid.', parsed.error)

  const db = requireDb(event)
  if (!(await getClient(db, id))) throw apiError(404, 'CLIENT_NOT_FOUND', 'Client not found.')

  return await setClientArchived(db, id, parsed.data.archived)
})
