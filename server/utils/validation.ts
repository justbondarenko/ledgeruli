import { z } from 'zod/v4'
import type { H3Event } from 'h3'
import { getRequestHeader, getRouterParam, readBody } from 'h3'
import { apiError } from './api'

export async function readJsonBody(event: H3Event) {
  if (getRequestHeader(event, 'content-type')?.split(';')[0]?.trim() !== 'application/json') {
    throw apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send a JSON request.')
  }
  return await readBody<unknown>(event)
}

const recordIdSchema = z.string().uuid('Record id must be a UUID.')

export function validatedRecordId(event: H3Event) {
  const parsed = recordIdSchema.safeParse(getRouterParam(event, 'id'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The record id is invalid.', parsed.error)
  return parsed.data
}

export function validatedAttachmentId(event: H3Event) {
  const parsed = recordIdSchema.safeParse(getRouterParam(event, 'id'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The attachment id is invalid.', parsed.error)
  return parsed.data
}

const monthParamSchema = z
  .string()
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])$/, 'Use a month in YYYY-MM format.')

export function validatedMonthParam(event: H3Event) {
  const parsed = monthParamSchema.safeParse(getRouterParam(event, 'month'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The month parameter is invalid.', parsed.error)
  return parsed.data
}

export function validatedPeriodParam(event: H3Event) {
  const parsed = monthParamSchema.safeParse(getRouterParam(event, 'period'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The period parameter is invalid.', parsed.error)
  return parsed.data
}

export function validatedBankAccountId(event: H3Event) {
  const parsed = recordIdSchema.safeParse(getRouterParam(event, 'id'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The bank account id is invalid.', parsed.error)
  return parsed.data
}

export function validatedClientId(event: H3Event) {
  const parsed = recordIdSchema.safeParse(getRouterParam(event, 'id'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The client id is invalid.', parsed.error)
  return parsed.data
}

export function validatedInvoiceId(event: H3Event) {
  const parsed = recordIdSchema.safeParse(getRouterParam(event, 'id'))
  if (!parsed.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The invoice id is invalid.', parsed.error)
  return parsed.data
}
