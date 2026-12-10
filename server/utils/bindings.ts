import type { H3Event } from 'h3'
import { apiError } from './api'

export interface D1Result<T = unknown> {
  results?: T[]
  success: boolean
  meta: { changes?: number }
}

export interface D1PreparedStatement {
  bind: (...values: unknown[]) => D1PreparedStatement
  first: <T = unknown>() => Promise<T | null>
  all: <T = unknown>() => Promise<D1Result<T>>
  run: () => Promise<D1Result>
}

export interface D1Database {
  prepare: (query: string) => D1PreparedStatement
  batch: (statements: D1PreparedStatement[]) => Promise<D1Result[]>
}

export interface R2ObjectBody {
  body: ReadableStream
  size: number
  httpMetadata?: { contentType?: string }
  customMetadata?: Record<string, string>
}

export interface R2Bucket {
  get: (key: string) => Promise<R2ObjectBody | null>
  put: (
    key: string,
    value: Uint8Array | ArrayBuffer,
    options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> },
  ) => Promise<unknown>
  delete: (keys: string | string[]) => Promise<void>
}

interface CloudflareEnv {
  DB?: D1Database
  ATTACHMENTS?: R2Bucket
}

function getEnv(event: H3Event): CloudflareEnv {
  return (event.context.cloudflare?.env ?? {}) as CloudflareEnv
}

export function requireDb(event: H3Event) {
  const db = getEnv(event).DB
  if (!db) {
    throw apiError(
      503,
      'DATABASE_NOT_CONFIGURED',
      'The D1 database binding is not configured for this deployment.',
    )
  }
  return db
}

export function requireAttachmentsBucket(event: H3Event) {
  const bucket = getEnv(event).ATTACHMENTS
  if (!bucket) {
    throw apiError(
      503,
      'ATTACHMENTS_NOT_CONFIGURED',
      'The R2 attachment binding is not configured for this deployment.',
    )
  }
  return bucket
}

export function optionalAttachmentsBucket(event: H3Event) {
  return getEnv(event).ATTACHMENTS
}
