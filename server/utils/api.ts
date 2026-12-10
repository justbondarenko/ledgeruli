import type { ZodError } from 'zod/v4'
import { createError } from 'h3'
import type { NbgRateError } from '../services/nbg'

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    issues?: Array<{ path: string; message: string }>
  }
}

export function apiError(statusCode: number, code: string, message: string, zodError?: ZodError) {
  const data: ApiErrorBody = {
    error: {
      code,
      message,
      ...(zodError && {
        issues: zodError.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      }),
    },
  }

  return createError({ statusCode, statusMessage: message, data })
}

export function nbgApiError(error: NbgRateError) {
  const statusCode = error.code === 'NBG_RATE_NOT_FOUND' ? 404 : 502
  return apiError(statusCode, error.code, error.message)
}
