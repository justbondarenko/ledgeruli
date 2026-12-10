import { bankAccountUpdateSchema } from '#shared/schemas/profile'
import { updateBankAccount } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedBankAccountId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedBankAccountId(event)
  const parsed = bankAccountUpdateSchema.safeParse(await readBody(event))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The bank account update is invalid.', parsed.error)

  const account = await updateBankAccount(requireDb(event), id, parsed.data)
  if (!account) throw apiError(404, 'BANK_ACCOUNT_NOT_FOUND', 'Bank account not found.')
  return account
})
