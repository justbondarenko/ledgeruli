import { getRecord, insertAttachments, listStoredAttachments } from '../../../db'
import type { StoredAttachment } from '../../../db'
import { apiError } from '../../../utils/api'
import { requireAttachmentsBucket, requireDb } from '../../../utils/bindings'
import { validatedRecordId } from '../../../utils/validation'

const MAX_ATTACHMENTS = 10
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

export default defineEventHandler(async (event) => {
  const recordId = validatedRecordId(event)
  const db = requireDb(event)
  const record = await getRecord(db, recordId)
  if (!record) throw apiError(404, 'RECORD_NOT_FOUND', 'Record not found.')

  const existingAttachments = await listStoredAttachments(db, recordId)
  const parts = await readMultipartFormData(event)
  if (!parts) throw apiError(400, 'VALIDATION_ERROR', 'Expected multipart form data.')

  const files: Array<{ filename: string; contentType: string; data: Uint8Array }> = []
  for (const part of parts) {
    if (part.filename && part.data) {
      files.push({
        filename: part.filename.slice(0, 255),
        contentType: part.type || 'application/octet-stream',
        data: part.data,
      })
    }
  }

  if (files.length === 0) {
    throw apiError(400, 'VALIDATION_ERROR', 'No files uploaded.')
  }

  if (existingAttachments.length + files.length > MAX_ATTACHMENTS) {
    throw apiError(
      413,
      'TOO_MANY_ATTACHMENTS',
      `A record can have at most ${MAX_ATTACHMENTS} attachments. Current: ${existingAttachments.length}, uploading: ${files.length}.`,
    )
  }

  const oversized = files.find((file) => file.data.byteLength > MAX_ATTACHMENT_SIZE)
  if (oversized) {
    throw apiError(
      413,
      'ATTACHMENT_TOO_LARGE',
      `${oversized.filename} is larger than the 10 MB attachment limit.`,
    )
  }

  const bucket = requireAttachmentsBucket(event)
  const newAttachments: StoredAttachment[] = files.map((file) => {
    const attachmentId = crypto.randomUUID()
    return {
      id: attachmentId,
      recordId,
      objectKey: `records/${recordId}/${attachmentId}`,
      filename: file.filename,
      contentType: file.contentType,
      size: file.data.byteLength,
    }
  })

  const uploadedKeys: string[] = []
  try {
    for (const [index, attachment] of newAttachments.entries()) {
      const file = files[index]!
      await bucket.put(attachment.objectKey, file.data, {
        httpMetadata: { contentType: attachment.contentType },
        customMetadata: {
          recordId,
          attachmentId: attachment.id,
        },
      })
      uploadedKeys.push(attachment.objectKey)
    }

    const inserted = await insertAttachments(db, newAttachments)
    setResponseStatus(event, 201)
    return inserted
  } catch (error) {
    if (uploadedKeys.length > 0) await bucket.delete(uploadedKeys)
    throw error
  }
})
