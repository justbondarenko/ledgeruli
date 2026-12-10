import { recordInputSchema } from '#shared/schemas/record'
import { multiplyDecimals } from '#shared/utils/decimal'
import { createRecord } from '../../db'
import type { StoredAttachment } from '../../db'
import { fetchNbgRate, NbgRateError } from '../../services/nbg'
import { apiError, nbgApiError } from '../../utils/api'
import { requireAttachmentsBucket, requireDb } from '../../utils/bindings'

const MAX_ATTACHMENTS = 10
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

function parseMultipart(parts: Awaited<ReturnType<typeof readMultipartFormData>>) {
  if (!parts) throw apiError(400, 'VALIDATION_ERROR', 'Expected a multipart form submission.')

  const fields: Record<string, string> = {}
  const files: Array<{ filename: string; contentType: string; data: Uint8Array }> = []

  for (const part of parts) {
    if (!part.name) continue

    if (part.filename) {
      files.push({
        filename: part.filename.slice(0, 255),
        contentType: part.type || 'application/octet-stream',
        data: part.data,
      })
    } else {
      fields[part.name] = new TextDecoder().decode(part.data)
    }
  }

  if (files.length > MAX_ATTACHMENTS) {
    throw apiError(
      413,
      'TOO_MANY_ATTACHMENTS',
      `A record can have at most ${MAX_ATTACHMENTS} attachments.`,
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

  const input = recordInputSchema.safeParse({
    date: fields.date,
    amount: fields.amount,
    currency: fields.currency,
    notes: fields.notes || undefined,
  })

  if (!input.success) throw apiError(400, 'VALIDATION_ERROR', 'The record is invalid.', input.error)

  return { input: input.data, files }
}

export default defineEventHandler(async (event) => {
  const { input, files } = parseMultipart(await readMultipartFormData(event))
  const db = requireDb(event)

  let publishedRate
  try {
    publishedRate = await fetchNbgRate(input.date, input.currency)
  } catch (error) {
    if (error instanceof NbgRateError) throw nbgApiError(error)
    throw error
  }

  const recordId = crypto.randomUUID()
  const createdAt = new Date().toISOString()
  const bucket = files.length > 0 ? requireAttachmentsBucket(event) : undefined
  const attachments: StoredAttachment[] = files.map((file) => {
    const id = crypto.randomUUID()
    return {
      id,
      recordId,
      objectKey: `records/${recordId}/${id}`,
      filename: file.filename,
      contentType: file.contentType,
      size: file.data.byteLength,
    }
  })

  const uploadedKeys: string[] = []
  try {
    if (bucket) {
      for (const [index, attachment] of attachments.entries()) {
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
    }

    const record = await createRecord(db, {
      id: recordId,
      date: input.date,
      amount: input.amount,
      currency: input.currency,
      rate: publishedRate.rate,
      rateValidFrom: publishedRate.validFromDate,
      gelAmount: multiplyDecimals(input.amount, publishedRate.rate),
      notes: input.notes || null,
      // The record form never mentions invoices; the link is made from the
      // invoice side only.
      invoiceId: null,
      createdAt,
      attachments,
    })

    setResponseStatus(event, 201)
    return record
  } catch (error) {
    if (bucket && uploadedKeys.length > 0) await bucket.delete(uploadedKeys)
    throw error
  }
})
