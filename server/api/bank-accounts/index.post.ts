import { bankAccountInputSchema } from '#shared/schemas/profile'
import { createBankAccount } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  const parsed = bankAccountInputSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The bank account is invalid.', parsed.error)

  const account = await createBankAccount(requireDb(event), parsed.data)
  setResponseStatus(event, 201)
  return account
})
