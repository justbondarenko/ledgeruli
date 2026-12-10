import { listBankAccounts } from '../../db'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event) => {
  return await listBankAccounts(requireDb(event))
})
