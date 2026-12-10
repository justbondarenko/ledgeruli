import { profileInputSchema } from '#shared/schemas/profile'
import { saveProfile } from '../db'
import { apiError } from '../utils/api'
import { requireDb } from '../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = profileInputSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The business profile is invalid.', parsed.error)

  return await saveProfile(requireDb(event), parsed.data)
})
