import { unmarkFiled } from '../../db'
import { requireDb } from '../../utils/bindings'
import { validatedPeriodParam } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await unmarkFiled(requireDb(event), validatedPeriodParam(event))
  return { ok: true }
})
