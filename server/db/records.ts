import type { Attachment, Currency, LedgerRecord } from '#shared/schemas/record'
import { recordSchema } from '#shared/schemas/record'
import type { Paginated, PaginationQuery } from '#shared/schemas/pagination'
import { DEFAULT_PAGE_SIZE, pageBounds } from '#shared/schemas/pagination'
import { addDecimals } from '#shared/utils/decimal'
import { nextMonth } from '#shared/utils/dates'
import type { D1Database } from '../utils/bindings'

interface RecordRow {
  id: string
  date: string
  amount: string
  currency: Currency
  rate: string
  rate_valid_from: string
  gel_amount: string
  notes: string | null
  invoice_id: string | null
  invoice_number: string | null
  created_at: string
  updated_at: string
}

interface AttachmentRow {
  id: string
  record_id: string
  object_key: string
  filename: string
  content_type: string
  size: number
}

// The number lives on the invoice, not the record: joined for the link's label
// so a renamed or deleted invoice cannot leave a stale one behind.
const RECORD_COLUMNS = `r.id, r.date, r.amount, r.currency, r.rate, r.rate_valid_from,
  r.gel_amount, r.notes, r.invoice_id, i.number AS invoice_number, r.created_at, r.updated_at`
const RECORD_FROM = `FROM records r LEFT JOIN invoices i ON i.id = r.invoice_id`

export interface StoredAttachment extends Attachment {
  recordId: string
  objectKey: string
}

export interface CreateRecordValues {
  id: string
  date: string
  amount: string
  currency: Currency
  rate: string
  rateValidFrom: string
  gelAmount: string
  notes: string | null
  invoiceId: string | null
  createdAt: string
  attachments: StoredAttachment[]
}

export interface UpdateRecordValues {
  date: string
  amount: string
  currency: Currency
  rate: string
  rateValidFrom: string
  gelAmount: string
  notes: string | null
  updatedAt: string
}

function toAttachment(row: AttachmentRow): Attachment {
  return {
    id: row.id,
    filename: row.filename,
    contentType: row.content_type,
    size: row.size,
  }
}

function toRecord(row: RecordRow, attachments: Attachment[] = []): LedgerRecord {
  return recordSchema.parse({
    id: row.id,
    date: row.date,
    amount: row.amount,
    currency: row.currency,
    rate: row.rate,
    rateValidFrom: row.rate_valid_from,
    gelAmount: row.gel_amount,
    notes: row.notes,
    attachments,
    invoiceId: row.invoice_id,
    invoiceNumber: row.invoice_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  })
}

async function attachmentsByRecord(db: D1Database, recordIds: string[]) {
  const grouped = new Map<string, Attachment[]>()
  if (recordIds.length === 0) return grouped

  const placeholders = recordIds.map(() => '?').join(', ')
  const result = await db
    .prepare(
      `SELECT id, record_id, object_key, filename, content_type, size
       FROM attachments
       WHERE record_id IN (${placeholders})
       ORDER BY created_at ASC`,
    )
    .bind(...recordIds)
    .all<AttachmentRow>()

  for (const row of result.results ?? []) {
    const current = grouped.get(row.record_id) ?? []
    current.push(toAttachment(row))
    grouped.set(row.record_id, current)
  }

  return grouped
}

export async function createRecord(db: D1Database, values: CreateRecordValues) {
  const statements = [
    db
      .prepare(
        `INSERT INTO records
          (id, date, amount, currency, rate, rate_valid_from, gel_amount, notes, invoice_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        values.id,
        values.date,
        values.amount,
        values.currency,
        values.rate,
        values.rateValidFrom,
        values.gelAmount,
        values.notes,
        values.invoiceId,
        values.createdAt,
        values.createdAt,
      ),
    ...values.attachments.map((attachment) =>
      db
        .prepare(
          `INSERT INTO attachments
            (id, record_id, object_key, filename, content_type, size, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          attachment.id,
          attachment.recordId,
          attachment.objectKey,
          attachment.filename,
          attachment.contentType,
          attachment.size,
          values.createdAt,
        ),
    ),
  ]

  await db.batch(statements)
  return toRecord(valuesToRow(values), values.attachments)
}

function valuesToRow(values: CreateRecordValues): RecordRow {
  return {
    id: values.id,
    date: values.date,
    amount: values.amount,
    currency: values.currency,
    rate: values.rate,
    rate_valid_from: values.rateValidFrom,
    gel_amount: values.gelAmount,
    notes: values.notes,
    invoice_id: values.invoiceId,
    invoice_number: null,
    created_at: values.createdAt,
    updated_at: values.createdAt,
  }
}

export async function getRecord(db: D1Database, id: string) {
  const row = await db
    .prepare(`SELECT ${RECORD_COLUMNS} ${RECORD_FROM} WHERE r.id = ?`)
    .bind(id)
    .first<RecordRow>()

  if (!row) return null

  const attachments = await attachmentsByRecord(db, [id])
  return toRecord(row, attachments.get(id))
}

/** A month or a whole year narrows the ledger to one declaration period. */
function periodRange(month?: string) {
  if (!month) return null

  const isYearOnly = /^\d{4}$/.test(month)
  return {
    start: isYearOnly ? `${month}-01-01` : `${month}-01`,
    end: isYearOnly ? `${Number(month) + 1}-01-01` : `${nextMonth(month)}-01`,
  }
}

export interface RecordTotals {
  totalUsd: string
  totalEur: string
  totalGel: string
  hasEur: boolean
}

export interface ListRecordsResult extends Paginated<LedgerRecord> {
  /**
   * Over the whole period, not the page: the ledger's figures are what the
   * declaration is filled in from, and a page of them means nothing.
   */
  totals: RecordTotals
}

export async function listRecords(
  db: D1Database,
  options: PaginationQuery & { month?: string } = { page: 1, perPage: DEFAULT_PAGE_SIZE },
): Promise<ListRecordsResult> {
  const range = periodRange(options.month)
  const where = range ? `WHERE r.date >= ? AND r.date < ?` : ''
  const bindings = range ? [range.start, range.end] : []
  const { limit, offset } = pageBounds(options)

  const pageStatement = db
    .prepare(
      `SELECT ${RECORD_COLUMNS} ${RECORD_FROM}
       ${where}
       ORDER BY r.date DESC, r.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(...bindings, limit, offset)

  const countStatement = db
    .prepare(`SELECT COUNT(*) AS total FROM records r ${where.replace('r.date', 'r.date')}`)
    .bind(...bindings)

  const sumStatement = db
    .prepare(`SELECT currency, amount, gel_amount FROM records r ${where}`)
    .bind(...bindings)

  const [pageResult, countRow, sumResult] = await Promise.all([
    pageStatement.all<RecordRow>(),
    countStatement.first<{ total: number }>(),
    sumStatement.all<{ currency: Currency; amount: string; gel_amount: string }>(),
  ])

  const rows = pageResult.results ?? []
  const attachments = await attachmentsByRecord(
    db,
    rows.map((row) => row.id),
  )

  const totals = (sumResult.results ?? []).reduce<RecordTotals>(
    (running, row) => ({
      totalUsd:
        row.currency === 'USD' ? addDecimals(running.totalUsd, row.amount) : running.totalUsd,
      totalEur:
        row.currency === 'EUR' ? addDecimals(running.totalEur, row.amount) : running.totalEur,
      totalGel: addDecimals(running.totalGel, row.gel_amount),
      hasEur: running.hasEur || row.currency === 'EUR',
    }),
    { totalUsd: '0', totalEur: '0', totalGel: '0', hasEur: false },
  )

  return {
    items: rows.map((row) => toRecord(row, attachments.get(row.id))),
    total: countRow?.total ?? 0,
    page: options.page,
    perPage: options.perPage,
    totals,
  }
}

/** Every month the ledger has anything in, for the period filter. */
export async function listRecordMonths(db: D1Database): Promise<string[]> {
  const result = await db
    .prepare(`SELECT DISTINCT substr(date, 1, 7) AS month FROM records ORDER BY month DESC`)
    .all<{ month: string }>()

  return (result.results ?? []).map((row) => row.month)
}

export async function updateRecord(db: D1Database, id: string, values: UpdateRecordValues) {
  const result = await db
    .prepare(
      `UPDATE records
       SET date = ?, amount = ?, currency = ?, rate = ?, rate_valid_from = ?, gel_amount = ?,
           notes = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      values.date,
      values.amount,
      values.currency,
      values.rate,
      values.rateValidFrom,
      values.gelAmount,
      values.notes,
      values.updatedAt,
      id,
    )
    .run()

  return (result.meta.changes ?? 0) > 0 ? getRecord(db, id) : null
}

export async function deleteRecord(db: D1Database, id: string) {
  // An invoice pointing at a deleted record would keep offering a link to
  // nothing. It stays paid — the money did land — but it loses the link.
  const [, result] = await db.batch([
    db.prepare('UPDATE invoices SET record_id = NULL WHERE record_id = ?').bind(id),
    db.prepare('DELETE FROM records WHERE id = ?').bind(id),
  ])

  return (result?.meta.changes ?? 0) > 0
}

export async function listStoredAttachments(db: D1Database, recordId: string) {
  const result = await db
    .prepare(
      `SELECT id, record_id, object_key, filename, content_type, size
       FROM attachments WHERE record_id = ? ORDER BY created_at ASC`,
    )
    .bind(recordId)
    .all<AttachmentRow>()

  return (result.results ?? []).map((row) => ({ ...toAttachment(row), objectKey: row.object_key }))
}

export async function getStoredAttachment(db: D1Database, id: string) {
  const row = await db
    .prepare(
      `SELECT id, record_id, object_key, filename, content_type, size
       FROM attachments WHERE id = ?`,
    )
    .bind(id)
    .first<AttachmentRow>()

  return row ? { ...toAttachment(row), objectKey: row.object_key } : null
}

export async function deleteStoredAttachment(db: D1Database, id: string) {
  const result = await db.prepare('DELETE FROM attachments WHERE id = ?').bind(id).run()
  return (result.meta.changes ?? 0) > 0
}

export async function insertAttachments(db: D1Database, attachments: StoredAttachment[]) {
  if (attachments.length === 0) return []
  const createdAt = new Date().toISOString()
  const statements = attachments.map((attachment) =>
    db
      .prepare(
        `INSERT INTO attachments
          (id, record_id, object_key, filename, content_type, size, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        attachment.id,
        attachment.recordId,
        attachment.objectKey,
        attachment.filename,
        attachment.contentType,
        attachment.size,
        createdAt,
      ),
  )
  await db.batch(statements)
  return attachments.map((a) => ({
    id: a.id,
    filename: a.filename,
    contentType: a.contentType,
    size: a.size,
  }))
}
