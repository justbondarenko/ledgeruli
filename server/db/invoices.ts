import type {
  BankSnapshot,
  ClientSnapshot,
  Invoice,
  InvoiceInput,
  InvoiceItem,
  InvoiceStatus,
  IssuerSnapshot,
} from '#shared/schemas/invoice'
import { invoiceSchema } from '#shared/schemas/invoice'
import type { Paginated, PaginationQuery } from '#shared/schemas/pagination'
import { DEFAULT_PAGE_SIZE, pageBounds } from '#shared/schemas/pagination'
import { formatInvoiceNumber, invoiceTotal } from '#shared/utils/invoice'
import { searchNeedle } from '#shared/utils/search'
import type { D1Database } from '../utils/bindings'

interface InvoiceRow {
  id: string
  number: string | null
  seq: number | null
  status: InvoiceStatus
  issue_date: string
  due_date: string
  currency: 'USD' | 'EUR'
  total: string
  items: string
  client_id: string | null
  client_snapshot: string
  bank_account_id: string | null
  bank_snapshot: string
  issuer_snapshot: string
  issued_at: string | null
  paid_at: string | null
  void_reason: string | null
  paid_amount: string | null
  paid_currency: 'USD' | 'EUR' | null
  record_id: string | null
  created_at: string
  updated_at: string
}

const COLUMNS = `id, number, seq, status, issue_date, due_date, currency, total, items,
  client_id, client_snapshot, bank_account_id, bank_snapshot, issuer_snapshot,
  issued_at, paid_at, void_reason, paid_amount, paid_currency, record_id, created_at, updated_at`

export interface InvoiceSnapshots {
  issuer: IssuerSnapshot
  bank: BankSnapshot
  client: ClientSnapshot
}

function toInvoice(row: InvoiceRow): Invoice {
  return invoiceSchema.parse({
    id: row.id,
    number: row.number,
    seq: row.seq,
    status: row.status,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    currency: row.currency,
    total: row.total,
    items: JSON.parse(row.items) as InvoiceItem[],
    clientId: row.client_id,
    client: JSON.parse(row.client_snapshot) as ClientSnapshot,
    bankAccountId: row.bank_account_id,
    bank: JSON.parse(row.bank_snapshot) as BankSnapshot,
    issuer: JSON.parse(row.issuer_snapshot) as IssuerSnapshot,
    issuedAt: row.issued_at,
    paidAt: row.paid_at,
    voidReason: row.void_reason,
    paidAmount: row.paid_amount,
    paidCurrency: row.paid_currency,
    recordId: row.record_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  })
}

/**
 * The number a new invoice would get if issued now. Drafts show it as
 * provisional; issuing reads it again under the unique index, which is what
 * actually decides.
 */
export async function nextInvoiceNumber(db: D1Database, year = new Date().getUTCFullYear()) {
  const row = await db
    .prepare(`SELECT MAX(seq) AS max FROM invoices WHERE substr(number, 5, 4) = ?`)
    .bind(String(year))
    .first<{ max: number | null }>()

  const seq = (row?.max ?? 0) + 1
  return { year, seq, number: formatInvoiceNumber(year, seq) }
}

/**
 * The column flattened the way the query is: searching "northwind software"
 * has to find "Northwind Software GmbH", and "3,000.00" a total of "3000".
 */
function flattened(column: string) {
  return `lower(replace(replace(${column}, ' ', ''), ',', ''))`
}

export interface ListInvoicesFilters extends PaginationQuery {
  status?: InvoiceStatus
  clientId?: string
  search?: string
}

export async function listInvoices(
  db: D1Database,
  filters: ListInvoicesFilters = { page: 1, perPage: DEFAULT_PAGE_SIZE },
): Promise<Paginated<Invoice>> {
  const conditions: string[] = []
  const bindings: (string | number)[] = []

  if (filters.status) {
    conditions.push('status = ?')
    bindings.push(filters.status)
  }
  if (filters.clientId) {
    conditions.push('client_id = ?')
    bindings.push(filters.clientId)
  }
  if (filters.search) {
    // The number, the client as the invoice prints it, and the amount. The
    // amount is compared at two decimal places so "3,000.00" typed from the
    // screen finds a total stored as "3000".
    const needle = `%${searchNeedle(filters.search)}%`
    conditions.push(
      `(${flattened('number')} LIKE ?
        OR ${flattened('client_snapshot')} LIKE ?
        OR printf('%.2f', CAST(total AS REAL)) LIKE ?)`,
    )
    bindings.push(needle, needle, needle)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const { limit, offset } = pageBounds(filters)

  const [pageResult, countRow] = await Promise.all([
    db
      .prepare(
        `SELECT ${COLUMNS} FROM invoices
         ${where}
         ORDER BY issue_date DESC, created_at DESC
         LIMIT ? OFFSET ?`,
      )
      .bind(...bindings, limit, offset)
      .all<InvoiceRow>(),
    db
      .prepare(`SELECT COUNT(*) AS total FROM invoices ${where}`)
      .bind(...bindings)
      .first<{
        total: number
      }>(),
  ])

  return {
    items: (pageResult.results ?? []).map(toInvoice),
    total: countRow?.total ?? 0,
    page: filters.page,
    perPage: filters.perPage,
  }
}

export async function getInvoice(db: D1Database, id: string): Promise<Invoice | null> {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM invoices WHERE id = ?`)
    .bind(id)
    .first<InvoiceRow>()

  return row ? toInvoice(row) : null
}

export async function createInvoice(
  db: D1Database,
  input: InvoiceInput,
  snapshots: InvoiceSnapshots,
): Promise<Invoice> {
  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()
  // Never the client's arithmetic.
  const total = invoiceTotal(input.items)

  await db
    .prepare(
      `INSERT INTO invoices
        (id, number, seq, status, issue_date, due_date, currency, total, items,
         client_id, client_snapshot, bank_account_id, bank_snapshot, issuer_snapshot,
         issued_at, paid_at, void_reason, paid_amount, paid_currency, record_id, created_at, updated_at)
       VALUES (?, NULL, NULL, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL, ?, ?)`,
    )
    .bind(
      id,
      input.issueDate,
      input.dueDate,
      input.currency,
      total,
      JSON.stringify(input.items),
      input.clientId,
      JSON.stringify(snapshots.client),
      input.bankAccountId,
      JSON.stringify(snapshots.bank),
      JSON.stringify(snapshots.issuer),
      createdAt,
      createdAt,
    )
    .run()

  const created = await getInvoice(db, id)
  if (!created) throw new Error('The invoice disappeared immediately after being written.')
  return created
}

export async function updateInvoice(
  db: D1Database,
  id: string,
  input: InvoiceInput,
  snapshots: InvoiceSnapshots,
): Promise<Invoice | null> {
  const updatedAt = new Date().toISOString()

  // Snapshots refresh on every draft save, so a draft prints exactly what it
  // will print once issued. `status = 'draft'` is the lock: an issued invoice
  // cannot be edited even if a caller reaches this far.
  const result = await db
    .prepare(
      `UPDATE invoices SET
        issue_date = ?, due_date = ?, currency = ?, total = ?, items = ?,
        client_id = ?, client_snapshot = ?, bank_account_id = ?, bank_snapshot = ?,
        issuer_snapshot = ?, updated_at = ?
       WHERE id = ? AND status = 'draft'`,
    )
    .bind(
      input.issueDate,
      input.dueDate,
      input.currency,
      invoiceTotal(input.items),
      JSON.stringify(input.items),
      input.clientId,
      JSON.stringify(snapshots.client),
      input.bankAccountId,
      JSON.stringify(snapshots.bank),
      JSON.stringify(snapshots.issuer),
      updatedAt,
      id,
    )
    .run()

  return result.meta.changes === 0 ? null : await getInvoice(db, id)
}

export type IssueResult = { ok: true; invoice: Invoice } | { ok: false; reason: 'not_draft' }

/**
 * Assigning the number is the whole job. The unique index is what actually
 * decides, so a lost race retries rather than handing two invoices one number.
 */
export async function issueInvoice(
  db: D1Database,
  id: string,
  snapshots: InvoiceSnapshots,
  year = new Date().getUTCFullYear(),
): Promise<IssueResult> {
  const issuedAt = new Date().toISOString()

  for (let attempt = 0; attempt < 5; attempt++) {
    const { seq, number } = await nextInvoiceNumber(db, year)

    try {
      const result = await db
        .prepare(
          `UPDATE invoices SET
            status = 'issued', number = ?, seq = ?, issued_at = ?,
            client_snapshot = ?, bank_snapshot = ?, issuer_snapshot = ?, updated_at = ?
           WHERE id = ? AND status = 'draft'`,
        )
        .bind(
          number,
          seq,
          issuedAt,
          JSON.stringify(snapshots.client),
          JSON.stringify(snapshots.bank),
          JSON.stringify(snapshots.issuer),
          issuedAt,
          id,
        )
        .run()

      if (result.meta.changes === 0) return { ok: false, reason: 'not_draft' }

      const invoice = await getInvoice(db, id)
      if (!invoice) return { ok: false, reason: 'not_draft' }
      return { ok: true, invoice }
    } catch (error) {
      // Someone else took this number between the read and the write.
      const message = error instanceof Error ? error.message : String(error)
      if (!message.includes('UNIQUE')) throw error
    }
  }

  throw new Error('Could not assign an invoice number after several attempts.')
}

export async function voidInvoice(
  db: D1Database,
  id: string,
  reason: string | null,
): Promise<Invoice | null> {
  const result = await db
    .prepare(
      `UPDATE invoices SET status = 'void', void_reason = ?, updated_at = ?
       WHERE id = ? AND status = 'issued'`,
    )
    .bind(reason, new Date().toISOString(), id)
    .run()

  return result.meta.changes === 0 ? null : await getInvoice(db, id)
}

/**
 * A copy is a fresh draft: same work, same client, none of the history. The
 * number, the status and anything about payment stay behind.
 */
export async function duplicateInvoice(
  db: D1Database,
  source: Invoice,
  issueDate: string,
  dueDate: string,
  snapshots: InvoiceSnapshots,
): Promise<Invoice> {
  return await createInvoice(
    db,
    {
      clientId: source.clientId!,
      bankAccountId: source.bankAccountId!,
      currency: source.currency,
      issueDate,
      dueDate,
      // New ids: the copy's items are its own, not shared rows.
      items: source.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
    },
    snapshots,
  )
}

export interface PaymentValues {
  recordId: string
  amount: string
  currency: 'USD' | 'EUR'
}

/** Paid is a status an issued invoice reaches, and only with a record behind it. */
export async function markInvoicePaid(
  db: D1Database,
  id: string,
  payment: PaymentValues,
): Promise<Invoice | null> {
  const paidAt = new Date().toISOString()

  const result = await db
    .prepare(
      `UPDATE invoices SET
        status = 'paid', paid_at = ?, paid_amount = ?, paid_currency = ?, record_id = ?, updated_at = ?
       WHERE id = ? AND status = 'issued'`,
    )
    .bind(paidAt, payment.amount, payment.currency, payment.recordId, paidAt, id)
    .run()

  return result.meta.changes === 0 ? null : await getInvoice(db, id)
}

/** Undoing a payment: the invoice goes back to waiting for one. */
export async function unpayInvoice(db: D1Database, id: string): Promise<Invoice | null> {
  const result = await db
    .prepare(
      `UPDATE invoices SET
        status = 'issued', paid_at = NULL, paid_amount = NULL, paid_currency = NULL,
        record_id = NULL, updated_at = ?
       WHERE id = ? AND status = 'paid'`,
    )
    .bind(new Date().toISOString(), id)
    .run()

  return result.meta.changes === 0 ? null : await getInvoice(db, id)
}

export async function deleteInvoice(db: D1Database, id: string): Promise<boolean> {
  const result = await db
    .prepare(`DELETE FROM invoices WHERE id = ? AND status = 'draft'`)
    .bind(id)
    .run()

  return (result.meta.changes ?? 0) > 0
}
