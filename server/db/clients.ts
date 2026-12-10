import type { Client, ClientInput, ClientUpdate } from '#shared/schemas/client'
import { clientSchema } from '#shared/schemas/client'
import type { Paginated, PaginationQuery } from '#shared/schemas/pagination'
import { DEFAULT_PAGE_SIZE, pageBounds } from '#shared/schemas/pagination'
import { searchNeedle } from '#shared/utils/search'
import type { D1Database } from '../utils/bindings'

interface ClientRow {
  id: string
  legal_name: string
  address_line1: string | null
  address_line2: string | null
  city: string | null
  postal_code: string | null
  country: string | null
  phone: string | null
  email: string | null
  tax_id: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
}

const COLUMNS = `id, legal_name, address_line1, address_line2, city, postal_code, country, phone, email, tax_id, archived_at, created_at, updated_at`

function toClient(row: ClientRow, invoiceCount = 0): Client {
  return clientSchema.parse({
    id: row.id,
    legalName: row.legal_name,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    postalCode: row.postal_code,
    country: row.country,
    phone: row.phone,
    email: row.email,
    taxId: row.tax_id,
    archivedAt: row.archived_at,
    invoiceCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  })
}

/**
 * Invoices arrive one migration later than clients, and this module has to work
 * in between.
 * ponytail: table probe; delete it once migration 0005 is the floor.
 */
async function hasInvoicesTable(db: D1Database) {
  const row = await db
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'invoices'`)
    .first<{ name: string }>()

  return Boolean(row)
}

async function invoiceCounts(db: D1Database): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  if (!(await hasInvoicesTable(db))) return counts

  const result = await db
    .prepare(
      `SELECT client_id, COUNT(*) AS count FROM invoices WHERE client_id IS NOT NULL GROUP BY client_id`,
    )
    .all<{ client_id: string; count: number }>()

  for (const row of result.results ?? []) counts.set(row.client_id, row.count)
  return counts
}

export async function countClientInvoices(db: D1Database, id: string): Promise<number> {
  if (!(await hasInvoicesTable(db))) return 0

  const row = await db
    .prepare(`SELECT COUNT(*) AS count FROM invoices WHERE client_id = ?`)
    .bind(id)
    .first<{ count: number }>()

  return row?.count ?? 0
}

/**
 * The column flattened the way the query is: searching "northwind software"
 * has to find "Northwind Software GmbH", and "3,000.00" a total of "3000".
 */
function flattened(column: string) {
  return `lower(replace(replace(${column}, ' ', ''), ',', ''))`
}

export interface ListClientsFilters extends PaginationQuery {
  includeArchived?: boolean
  search?: string
}

export async function listClients(
  db: D1Database,
  filters: ListClientsFilters = { page: 1, perPage: DEFAULT_PAGE_SIZE },
): Promise<Paginated<Client>> {
  const conditions: string[] = []
  const bindings: (string | number)[] = []

  if (!filters.includeArchived) conditions.push('archived_at IS NULL')
  if (filters.search) {
    const needle = `%${searchNeedle(filters.search)}%`
    conditions.push(
      `(${flattened('legal_name')} LIKE ?
        OR ${flattened('tax_id')} LIKE ?
        OR ${flattened('email')} LIKE ?)`,
    )
    bindings.push(needle, needle, needle)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const { limit, offset } = pageBounds(filters)

  const [pageResult, countRow] = await Promise.all([
    db
      .prepare(
        `SELECT ${COLUMNS} FROM clients
         ${where}
         ORDER BY legal_name COLLATE NOCASE ASC
         LIMIT ? OFFSET ?`,
      )
      .bind(...bindings, limit, offset)
      .all<ClientRow>(),
    db
      .prepare(`SELECT COUNT(*) AS total FROM clients ${where}`)
      .bind(...bindings)
      .first<{
        total: number
      }>(),
  ])

  const rows = pageResult.results ?? []
  const counts = await invoiceCounts(db)

  return {
    items: rows.map((row) => toClient(row, counts.get(row.id) ?? 0)),
    total: countRow?.total ?? 0,
    page: filters.page,
    perPage: filters.perPage,
  }
}

export async function getClient(db: D1Database, id: string): Promise<Client | null> {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM clients WHERE id = ?`)
    .bind(id)
    .first<ClientRow>()

  return row ? toClient(row, await countClientInvoices(db, id)) : null
}

export async function createClient(db: D1Database, values: ClientInput): Promise<Client> {
  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()

  await db
    .prepare(
      `INSERT INTO clients
        (id, legal_name, address_line1, address_line2, city, postal_code, country, phone, email, tax_id, archived_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
    )
    .bind(
      id,
      values.legalName,
      values.addressLine1,
      values.addressLine2,
      values.city,
      values.postalCode,
      values.country,
      values.phone,
      values.email,
      values.taxId,
      createdAt,
      createdAt,
    )
    .run()

  return clientSchema.parse({
    ...values,
    id,
    archivedAt: null,
    invoiceCount: 0,
    createdAt,
    updatedAt: createdAt,
  })
}

export async function updateClient(
  db: D1Database,
  id: string,
  values: ClientUpdate,
): Promise<Client | null> {
  const existing = await getClient(db, id)
  if (!existing) return null

  const updatedAt = new Date().toISOString()

  await db
    .prepare(
      `UPDATE clients SET
        legal_name = ?, address_line1 = ?, address_line2 = ?, city = ?, postal_code = ?,
        country = ?, phone = ?, email = ?, tax_id = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      values.legalName,
      values.addressLine1,
      values.addressLine2,
      values.city,
      values.postalCode,
      values.country,
      values.phone,
      values.email,
      values.taxId,
      updatedAt,
      id,
    )
    .run()

  return clientSchema.parse({
    ...values,
    id,
    archivedAt: existing.archivedAt,
    invoiceCount: existing.invoiceCount,
    createdAt: existing.createdAt,
    updatedAt,
  })
}

export async function setClientArchived(
  db: D1Database,
  id: string,
  archived: boolean,
): Promise<Client | null> {
  const updatedAt = new Date().toISOString()

  await db
    .prepare(`UPDATE clients SET archived_at = ?, updated_at = ? WHERE id = ?`)
    .bind(archived ? updatedAt : null, updatedAt, id)
    .run()

  return await getClient(db, id)
}

export type DeleteClientResult = 'deleted' | 'not_found' | { inUse: number }

export async function deleteClient(db: D1Database, id: string): Promise<DeleteClientResult> {
  const existing = await getClient(db, id)
  if (!existing) return 'not_found'

  // A client with history is archived, not deleted: the invoices keep their own
  // copy of the details, but the link back to "everything for this client" is
  // worth more than a tidy list.
  const invoices = await countClientInvoices(db, id)
  if (invoices > 0) return { inUse: invoices }

  await db.prepare(`DELETE FROM clients WHERE id = ?`).bind(id).run()
  return 'deleted'
}
