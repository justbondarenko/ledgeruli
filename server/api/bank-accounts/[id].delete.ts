import { deleteBankAccount } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedBankAccountId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const result = await deleteBankAccount(requireDb(event), validatedBankAccountId(event))

  if (result === 'not_found')
    throw apiError(404, 'BANK_ACCOUNT_NOT_FOUND', 'Bank account not found.')
  if (result === 'last_account') {
    throw apiError(
      409,
      'LAST_BANK_ACCOUNT',
      'At least one bank account must remain — an invoice needs somewhere to be paid into.',
    )
  }

  return { ok: true }
})
