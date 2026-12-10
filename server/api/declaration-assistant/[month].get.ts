import { prepareDeclaration } from '../../services/declaration-assistant'
import { requireDb } from '../../utils/bindings'
import { validatedMonthParam } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const month = validatedMonthParam(event)
  return await prepareDeclaration(requireDb(event), month)
})
