// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { D1Database } from '../../server/utils/bindings'
import {
  countClientInvoices,
  createClient,
  deleteClient,
  getClient,
  listClients,
  setClientArchived,
  updateClient,
} from '../../server/db/clients'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import { createTestDb } from '../helpers/d1'

/** The list is paginated; most of these tests only care about the rows. */
const page = { page: 1, perPage: DEFAULT_PAGE_SIZE }
const list = async (db: D1Database, filters: Record<string, unknown> = {}) =>
  (await listClients(db, { ...page, ...filters })).items

const MIGRATION = 'migrations/0004_create_clients.sql'

const minimal = {
  legalName: 'Northwind Software GmbH',
  addressLine1: null,
  addressLine2: null,
  city: null,
  postalCode: null,
  country: null,
  phone: null,
  email: null,
  taxId: null,
}

const full = {
  ...minimal,
  legalName: 'Acme Trading LLC',
  addressLine1: 'Torstraße 140',
  city: 'Berlin',
  postalCode: '10119',
  country: 'Germany',
  email: 'ap@acme.example',
  taxId: 'DE123456789',
}

/** Stands in for migration 0005 so the invoice-aware paths can be exercised. */
function addInvoicesTable(db: D1Database) {
  return db.prepare(`CREATE TABLE invoices (id TEXT PRIMARY KEY, client_id TEXT)`).run()
}

describe('clients', () => {
  let db: D1Database

  beforeEach(() => {
    db = createTestDb([MIGRATION])
  })

  it('stores a client with nothing but a legal name', async () => {
    const client = await createClient(db, minimal)

    expect(client).toMatchObject({ legalName: 'Northwind Software GmbH', archivedAt: null })
    expect(await getClient(db, client.id)).toMatchObject({ city: null, taxId: null })
  })

  it('round-trips every field and updates in place', async () => {
    const client = await createClient(db, full)
    expect(await getClient(db, client.id)).toMatchObject(full)

    // An update carries the whole field set, so blanking a field clears it.
    await updateClient(db, client.id, {
      ...full,
      city: 'Hamburg',
      email: 'billing@acme.example',
      taxId: null,
    })

    expect(await getClient(db, client.id)).toMatchObject({
      city: 'Hamburg',
      email: 'billing@acme.example',
      legalName: 'Acme Trading LLC',
      taxId: null,
    })
  })

  it('sorts by name regardless of case', async () => {
    await createClient(db, { ...minimal, legalName: 'zeta ltd' })
    await createClient(db, { ...minimal, legalName: 'Alpha AB' })

    expect((await list(db)).map((client) => client.legalName)).toEqual(['Alpha AB', 'zeta ltd'])
  })

  it('hides archived clients from the picker but keeps them resolvable', async () => {
    const client = await createClient(db, minimal)
    await setClientArchived(db, client.id, true)

    expect(await list(db)).toHaveLength(0)
    expect(await list(db, { includeArchived: true })).toHaveLength(1)
    expect(await getClient(db, client.id)).toMatchObject({ archivedAt: expect.any(String) })

    await setClientArchived(db, client.id, false)
    expect(await list(db)).toHaveLength(1)
  })

  it('deletes an unused client and reports a missing one', async () => {
    const client = await createClient(db, minimal)

    expect(await deleteClient(db, client.id)).toBe('deleted')
    expect(await getClient(db, client.id)).toBeNull()
    expect(await deleteClient(db, crypto.randomUUID())).toBe('not_found')
    expect(await updateClient(db, crypto.randomUUID(), minimal)).toBeNull()
  })

  it('counts nothing while the invoices table is still a migration away', async () => {
    const client = await createClient(db, minimal)

    expect(await countClientInvoices(db, client.id)).toBe(0)
    expect((await list(db))[0]!.invoiceCount).toBe(0)
  })

  it('refuses to delete a client that is on an invoice, and counts them', async () => {
    const client = await createClient(db, minimal)
    const other = await createClient(db, { ...minimal, legalName: 'Unused Oy' })
    await addInvoicesTable(db)
    await db
      .prepare(`INSERT INTO invoices (id, client_id) VALUES (?, ?), (?, ?)`)
      .bind(crypto.randomUUID(), client.id, crypto.randomUUID(), client.id)
      .run()

    expect(await deleteClient(db, client.id)).toEqual({ inUse: 2 })
    expect(await getClient(db, client.id)).toMatchObject({ invoiceCount: 2 })
    // The count is per client, not a global tally.
    expect(await deleteClient(db, other.id)).toBe('deleted')
  })

  it('returns one page at a time, with the size of the whole set', async () => {
    for (const index of [1, 2, 3, 4, 5]) {
      await createClient(db, { ...minimal, legalName: `Client ${index}` })
    }

    const first = await listClients(db, { page: 1, perPage: 2 })
    const second = await listClients(db, { page: 2, perPage: 2 })
    const last = await listClients(db, { page: 3, perPage: 2 })

    expect(first.items.map((client) => client.legalName)).toEqual(['Client 1', 'Client 2'])
    expect(second.items.map((client) => client.legalName)).toEqual(['Client 3', 'Client 4'])
    expect(last.items).toHaveLength(1)
    // The total is the set, not the page — the list cannot count what it never
    // fetched, and it needs the number to say how far through it is.
    expect(first.total).toBe(5)
    expect(first).toMatchObject({ page: 1, perPage: 2 })
  })

  it('reads an out-of-range page as empty rather than failing', async () => {
    await createClient(db, minimal)

    const page = await listClients(db, { page: 9, perPage: 10 })

    expect(page.items).toEqual([])
    expect(page.total).toBe(1)
  })

  it('searches name, tax id and email, however the query is typed', async () => {
    await createClient(db, {
      ...minimal,
      legalName: 'Northwind Software GmbH',
      taxId: 'DE123456789',
      email: 'ap@northwind.example',
    })
    await createClient(db, { ...minimal, legalName: 'Acme Trading LLC' })

    const found = async (search: string) => (await listClients(db, { ...page, search })).items

    expect(await found('northwind')).toHaveLength(1)
    // Spaces are flattened on both sides, so a multi-word query still matches.
    expect(await found('Northwind Software')).toHaveLength(1)
    expect(await found('NORTHWIND')).toHaveLength(1)
    expect(await found('de1234')).toHaveLength(1)
    expect(await found('ap@northwind')).toHaveLength(1)
    expect(await found('acme')).toHaveLength(1)
    expect(await found('zzz')).toHaveLength(0)
  })

  it('counts only what the search matched', async () => {
    for (const index of [1, 2, 3]) {
      await createClient(db, { ...minimal, legalName: `Searchable ${index}` })
    }
    await createClient(db, { ...minimal, legalName: 'Something else' })

    const result = await listClients(db, { page: 1, perPage: 2, search: 'searchable' })

    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(3)
  })
})
