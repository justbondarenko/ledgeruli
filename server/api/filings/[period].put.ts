import { markFiled } from '../../db'
import { requireDb } from '../../utils/bindings'
import { validatedPeriodParam } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  return await markFiled(requireDb(event), validatedPeriodParam(event))
})
