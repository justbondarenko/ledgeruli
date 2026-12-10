import { attachmentDisposition } from '#shared/utils/attachments'
import { getStoredAttachment } from '../../db'
import { apiError } from '../../utils/api'
import { requireAttachmentsBucket, requireDb } from '../../utils/bindings'
import { validatedAttachmentId } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const id = validatedAttachmentId(event)
  const db = requireDb(event)
  const attachment = await getStoredAttachment(db, id)
  if (!attachment) throw apiError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found.')

  const bucket = requireAttachmentsBucket(event)
  const object = await bucket.get(attachment.objectKey)
  if (!object) throw apiError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment file not found in storage.')

  const contentType =
    object.httpMetadata?.contentType || attachment.contentType || 'application/octet-stream'
  const disposition = attachmentDisposition(contentType, getQuery(event).preview === '1')

  setResponseHeader(event, 'Content-Type', contentType)
  setResponseHeader(
    event,
    'Content-Disposition',
    `${disposition}; filename="${encodeURIComponent(attachment.filename)}"`,
  )
  setResponseHeader(event, 'Content-Length', object.size)
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  return object.body
})
