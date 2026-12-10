import { deleteStoredAttachment, getStoredAttachment } from '../../db'
import { apiError } from '../../utils/api'
import { optionalAttachmentsBucket, requireDb } from '../../utils/bindings'
import { validatedAttachmentId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedAttachmentId(event)
  const db = requireDb(event)
  const attachment = await getStoredAttachment(db, id)
  if (!attachment) throw apiError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found.')

  const bucket = optionalAttachmentsBucket(event)
  if (bucket) {
    await bucket.delete(attachment.objectKey)
  }

  const deleted = await deleteStoredAttachment(db, id)
  if (!deleted) throw apiError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found.')

  setResponseStatus(event, 204)
  return null
})
