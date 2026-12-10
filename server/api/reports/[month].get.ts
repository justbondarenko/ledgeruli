import { getMonthlyReport } from '../../db'
import { requireDb } from '../../utils/bindings'
import { validatedMonthParam } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const month = validatedMonthParam(event)
  return await getMonthlyReport(requireDb(event), month)
})
