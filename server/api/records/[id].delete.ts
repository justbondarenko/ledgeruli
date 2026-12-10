import { deleteRecord, getRecord, listStoredAttachments } from '../../db'
import { apiError } from '../../utils/api'
import { optionalAttachmentsBucket, requireDb } from '../../utils/bindings'
import { validatedRecordId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedRecordId(event)
  const db = requireDb(event)
  const existing = await getRecord(db, id)
  if (!existing) throw apiError(404, 'RECORD_NOT_FOUND', 'Record not found.')

  const attachments = await listStoredAttachments(db, id)
  const deleted = await deleteRecord(db, id)
  if (!deleted) throw apiError(404, 'RECORD_NOT_FOUND', 'Record not found.')

  const bucket = optionalAttachmentsBucket(event)
  if (bucket && attachments.length > 0)
    await bucket.delete(attachments.map((attachment) => attachment.objectKey))

  setResponseStatus(event, 204)
  return null
})
