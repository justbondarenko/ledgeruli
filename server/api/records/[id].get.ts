import { getRecord } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { validatedRecordId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedRecordId(event)
  const record = await getRecord(requireDb(event), id)
  if (!record) throw apiError(404, 'RECORD_NOT_FOUND', 'Record not found.')
  return record
})
