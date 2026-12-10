// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { InvoiceInput } from '#shared/schemas/invoice'
import type { D1Database } from '../../server/utils/bindings'
import type { InvoiceSnapshots } from '../../server/db/invoices'
import { createRecord, deleteRecord, getRecord } from '../../server/db/records'
import {
  createInvoice,
  deleteInvoice,
  duplicateInvoice,
  getInvoice,
  issueInvoice,
  listInvoices,
  markInvoicePaid,
  nextInvoiceNumber,
  unpayInvoice,
  updateInvoice,
  voidInvoice,
} from '../../server/db/invoices'
import { createBankAccount } from '../../server/db/profile'
import { createClient } from '../../server/db/clients'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import { createTestDb } from '../helpers/d1'

const page = { page: 1, perPage: DEFAULT_PAGE_SIZE }
const list = async (db: D1Database, filters: Record<string, unknown> = {}) =>
  (await listInvoices(db, { ...page, ...filters })).items

const MIGRATIONS = [
  'migrations/0001_create_records.sql',
  'migrations/0003_create_profile_and_bank_accounts.sql',
  'migrations/0004_create_clients.sql',
  'migrations/0005_create_invoices.sql',
  'migrations/0006_add_record_invoice_link.sql',
]

const snapshots: InvoiceSnapshots = {
  issuer: {
    legalName: 'Alex Example IE',
    addressLine1: '12 Rustaveli Avenue',
    addressLine2: null,
    city: 'Tbilisi',
    postalCode: '0108',
    country: 'Georgia',
    phone: null,
    email: null,
    taxId: '123456789',
  },
  bank: {
    beneficiary: 'Alex Example',
    bankName: 'Bank of Georgia',
    iban: 'GE29NB0000000101904917',
    swift: 'BAGAGE22',
  },
  client: {
    legalName: 'Northwind Software GmbH',
    addressLine1: null,
    addressLine2: null,
    city: 'Berlin',
    postalCode: null,
    country: 'Germany',
    phone: null,
    email: null,
    taxId: 'DE123456789',
  },
}

// Real rows: the FKs reject an invoice pointing at a client or an account that
// does not exist, which is the point of having them.
let clientId = ''
let otherClientId = ''
let bankAccountId = ''

const input = (overrides: Partial<InvoiceInput> = {}): InvoiceInput => ({
  clientId,
  bankAccountId,
  currency: 'USD',
  issueDate: '2026-09-19',
  dueDate: '2026-09-29',
  items: [
    {
      id: '7c1f6f3e-4c2a-4c6b-8f1d-2a9b0c5d1e11',
      title: 'Retainer',
      description: null,
      amount: '6000',
    },
    {
      id: '2d8a5b41-9f3c-4de2-9a77-6b0c1e4f8a22',
      title: 'Workshop',
      description: 'One day',
      amount: '1400.55',
    },
  ],
  ...overrides,
})

/** Issuing lands in Stage 9; these tests need numbered rows before then. */
async function markIssued(db: D1Database, id: string, number: string, seq: number) {
  await db
    .prepare(
      `UPDATE invoices SET status = 'issued', number = ?, seq = ?, issued_at = ? WHERE id = ?`,
    )
    .bind(number, seq, new Date().toISOString(), id)
    .run()
}

describe('invoices', () => {
  let db: D1Database

  beforeEach(async () => {
    db = createTestDb(MIGRATIONS)
    clientId = (await createClient(db, { ...snapshots.client })).id
    otherClientId = (await createClient(db, { ...snapshots.client, legalName: 'Acme' })).id
    bankAccountId = (
      await createBankAccount(db, { ...snapshots.bank, label: 'Bank of Georgia USD' })
    ).id
  })

  it('stores a draft with no number and the server-derived total', async () => {
    const invoice = await createInvoice(db, input(), snapshots)

    expect(invoice).toMatchObject({ status: 'draft', number: null, seq: null })
    // 6000 + 1400.55, summed as decimals rather than floats.
    expect(invoice.total).toBe('7400.55')
    expect(invoice.items).toHaveLength(2)
  })

  it('round-trips the items and all three snapshots through JSON', async () => {
    const created = await createInvoice(db, input(), snapshots)
    const stored = await getInvoice(db, created.id)

    expect(stored?.items[1]).toMatchObject({ title: 'Workshop', description: 'One day' })
    expect(stored?.issuer).toEqual(snapshots.issuer)
    expect(stored?.bank).toEqual(snapshots.bank)
    expect(stored?.client).toEqual(snapshots.client)
  })

  it('accepts a draft with no items at all', async () => {
    const invoice = await createInvoice(db, input({ items: [] }), snapshots)

    expect(invoice.items).toEqual([])
    expect(invoice.total).toBe('0')
  })

  it('recomputes the total on every save', async () => {
    const created = await createInvoice(db, input(), snapshots)

    const updated = await updateInvoice(
      db,
      created.id,
      input({
        items: [
          { id: created.items[0]!.id, title: 'Retainer', description: null, amount: '250.25' },
        ],
      }),
      snapshots,
    )

    expect(updated?.total).toBe('250.25')
    expect((await getInvoice(db, created.id))?.items).toHaveLength(1)
  })

  it('refreshes the snapshots while the invoice is a draft', async () => {
    const created = await createInvoice(db, input(), snapshots)
    const renamed = {
      ...snapshots,
      client: { ...snapshots.client, legalName: 'Northwind Software SE' },
    }

    const updated = await updateInvoice(db, created.id, input(), renamed)

    expect(updated?.client.legalName).toBe('Northwind Software SE')
  })

  it('refuses to edit or delete anything but a draft', async () => {
    const created = await createInvoice(db, input(), snapshots)
    await markIssued(db, created.id, 'INV-2026-0001', 1)

    expect(await updateInvoice(db, created.id, input({ currency: 'EUR' }), snapshots)).toBeNull()
    expect(await deleteInvoice(db, created.id)).toBe(false)
    expect((await getInvoice(db, created.id))?.currency).toBe('USD')
  })

  it('deletes a draft', async () => {
    const created = await createInvoice(db, input(), snapshots)

    expect(await deleteInvoice(db, created.id)).toBe(true)
    expect(await getInvoice(db, created.id)).toBeNull()
  })

  it('numbers from one, per year, after the highest issued', async () => {
    expect(await nextInvoiceNumber(db, 2026)).toMatchObject({ seq: 1, number: 'INV-2026-0001' })

    const first = await createInvoice(db, input(), snapshots)
    await markIssued(db, first.id, 'INV-2026-0001', 1)
    const second = await createInvoice(db, input(), snapshots)
    await markIssued(db, second.id, 'INV-2026-0002', 2)

    expect(await nextInvoiceNumber(db, 2026)).toMatchObject({ seq: 3, number: 'INV-2026-0003' })
    // A new year restarts the sequence, even though the rows are still there.
    expect(await nextInvoiceNumber(db, 2027)).toMatchObject({ seq: 1, number: 'INV-2027-0001' })
  })

  it('rejects a second invoice with the same number', async () => {
    const first = await createInvoice(db, input(), snapshots)
    const second = await createInvoice(db, input(), snapshots)
    await markIssued(db, first.id, 'INV-2026-0001', 1)

    await expect(markIssued(db, second.id, 'INV-2026-0001', 1)).rejects.toThrow()
  })

  it('filters the list by status and by client', async () => {
    const draft = await createInvoice(db, input(), snapshots)
    const issued = await createInvoice(db, input({ clientId: otherClientId }), snapshots)
    await markIssued(db, issued.id, 'INV-2026-0001', 1)

    expect(await list(db)).toHaveLength(2)
    expect((await list(db, { status: 'draft' }))[0]?.id).toBe(draft.id)
    expect((await list(db, { status: 'issued' }))[0]?.id).toBe(issued.id)
    expect(await list(db, { clientId: issued.clientId! })).toHaveLength(1)
  })

  it('sorts the list by issue date, newest first', async () => {
    await createInvoice(db, input({ issueDate: '2026-09-01', dueDate: '2026-09-11' }), snapshots)
    await createInvoice(db, input({ issueDate: '2026-09-20', dueDate: '2026-09-30' }), snapshots)

    expect((await list(db)).map((invoice) => invoice.issueDate)).toEqual([
      '2026-09-20',
      '2026-09-01',
    ])
  })

  it('issues a draft with the next number and freezes it there', async () => {
    const created = await createInvoice(db, input(), snapshots)
    const result = await issueInvoice(db, created.id, snapshots, 2026)

    expect(result.ok).toBe(true)
    expect(result.ok && result.invoice).toMatchObject({
      status: 'issued',
      number: 'INV-2026-0001',
      seq: 1,
    })
    expect(result.ok && result.invoice.issuedAt).toEqual(expect.any(String))
  })

  it('numbers issued invoices in sequence and restarts the year', async () => {
    const first = await createInvoice(db, input(), snapshots)
    const second = await createInvoice(db, input(), snapshots)
    const third = await createInvoice(db, input(), snapshots)

    await issueInvoice(db, first.id, snapshots, 2026)
    await issueInvoice(db, second.id, snapshots, 2026)
    await issueInvoice(db, third.id, snapshots, 2027)

    expect((await getInvoice(db, second.id))?.number).toBe('INV-2026-0002')
    expect((await getInvoice(db, third.id))?.number).toBe('INV-2027-0001')
  })

  it('issues the snapshot given at issue time, not the one the draft held', async () => {
    const created = await createInvoice(db, input(), snapshots)
    const moved = {
      ...snapshots,
      issuer: { ...snapshots.issuer, addressLine1: '9 Chavchavadze Avenue' },
    }

    await issueInvoice(db, created.id, moved, 2026)

    expect((await getInvoice(db, created.id))?.issuer.addressLine1).toBe('9 Chavchavadze Avenue')
  })

  it('refuses to issue anything that is not a draft', async () => {
    const created = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, created.id, snapshots, 2026)

    const again = await issueInvoice(db, created.id, snapshots, 2026)

    expect(again).toEqual({ ok: false, reason: 'not_draft' })
    // The first number stands; a second attempt does not burn another one.
    expect((await getInvoice(db, created.id))?.number).toBe('INV-2026-0001')
    expect(await nextInvoiceNumber(db, 2026)).toMatchObject({ seq: 2 })
  })

  it('voids an issued invoice with its reason, and nothing else', async () => {
    const draft = await createInvoice(db, input(), snapshots)
    expect(await voidInvoice(db, draft.id, 'wrong client')).toBeNull()

    await issueInvoice(db, draft.id, snapshots, 2026)
    const voided = await voidInvoice(db, draft.id, 'wrong client')

    expect(voided).toMatchObject({ status: 'void', voidReason: 'wrong client' })
    // Void is terminal: the number stays with it and it cannot be voided twice.
    expect(voided?.number).toBe('INV-2026-0001')
    expect(await voidInvoice(db, draft.id, 'again')).toBeNull()
  })

  it('copies an invoice into a fresh draft with new item ids', async () => {
    const source = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, source.id, snapshots, 2026)
    const issued = (await getInvoice(db, source.id))!

    const copy = await duplicateInvoice(db, issued, '2026-10-01', '2026-10-11', snapshots)

    expect(copy).toMatchObject({
      status: 'draft',
      number: null,
      seq: null,
      issuedAt: null,
      issueDate: '2026-10-01',
      dueDate: '2026-10-11',
      total: issued.total,
    })
    expect(copy.items.map((item) => item.title)).toEqual(issued.items.map((item) => item.title))
    expect(copy.items.map((item) => item.id)).not.toEqual(issued.items.map((item) => item.id))
  })

  /** The record the pay route writes, without the route's rate fetch. */
  async function payment(invoiceId: string, number: string, amount = '1180.25') {
    const recordId = crypto.randomUUID()
    await createRecord(db, {
      id: recordId,
      date: '2026-09-18',
      amount,
      currency: 'USD',
      rate: '2.6076',
      rateValidFrom: '2026-09-18T00:00:00.000Z',
      gelAmount: '3077.6199',
      notes: `Invoice ${number}`,
      invoiceId,
      createdAt: new Date().toISOString(),
      attachments: [],
    })
    return recordId
  }

  it('marks an issued invoice paid with what actually landed', async () => {
    const created = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, created.id, snapshots, 2026)
    const recordId = await payment(created.id, 'INV-2026-0001')

    const paid = await markInvoicePaid(db, created.id, {
      recordId,
      amount: '1180.25',
      currency: 'USD',
    })

    // What was billed and what arrived are different numbers, and both are kept.
    expect(paid).toMatchObject({
      status: 'paid',
      total: '7400.55',
      paidAmount: '1180.25',
      paidCurrency: 'USD',
      recordId,
    })
    expect(paid?.paidAt).toEqual(expect.any(String))
  })

  it('refuses to mark a draft or a void invoice paid', async () => {
    const draft = await createInvoice(db, input(), snapshots)
    const values = { recordId: crypto.randomUUID(), amount: '10', currency: 'USD' as const }

    expect(await markInvoicePaid(db, draft.id, values)).toBeNull()

    await issueInvoice(db, draft.id, snapshots, 2026)
    await voidInvoice(db, draft.id, null)
    expect(await markInvoicePaid(db, draft.id, values)).toBeNull()
  })

  it('takes the payment back off, leaving the invoice awaiting one', async () => {
    const created = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, created.id, snapshots, 2026)
    const recordId = await payment(created.id, 'INV-2026-0001')
    await markInvoicePaid(db, created.id, { recordId, amount: '1180.25', currency: 'USD' })

    const reverted = await unpayInvoice(db, created.id)

    expect(reverted).toMatchObject({
      status: 'issued',
      paidAt: null,
      paidAmount: null,
      paidCurrency: null,
      recordId: null,
    })
    // The number survives: it was issued, and that has not been undone.
    expect(reverted?.number).toBe('INV-2026-0001')
    expect(await unpayInvoice(db, created.id)).toBeNull()
  })

  it('gives the record the invoice id and reads back its number', async () => {
    const created = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, created.id, snapshots, 2026)
    const recordId = await payment(created.id, 'INV-2026-0001')

    expect(await getRecord(db, recordId)).toMatchObject({
      invoiceId: created.id,
      invoiceNumber: 'INV-2026-0001',
      notes: 'Invoice INV-2026-0001',
    })
  })

  it('leaves an invoice paid but unlinked when its record is deleted', async () => {
    const created = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, created.id, snapshots, 2026)
    const recordId = await payment(created.id, 'INV-2026-0001')
    await markInvoicePaid(db, created.id, { recordId, amount: '1180.25', currency: 'USD' })

    await deleteRecord(db, recordId)

    // The money did land; only the link to the record is gone.
    expect(await getInvoice(db, created.id)).toMatchObject({
      status: 'paid',
      paidAmount: '1180.25',
      recordId: null,
    })
  })

  it('leaves a record made by hand with no invoice at all', async () => {
    const recordId = crypto.randomUUID()
    await createRecord(db, {
      id: recordId,
      date: '2026-09-18',
      amount: '500',
      currency: 'USD',
      rate: '2.6076',
      rateValidFrom: '2026-09-18T00:00:00.000Z',
      gelAmount: '1303.8',
      notes: 'Direct transfer',
      invoiceId: null,
      createdAt: new Date().toISOString(),
      attachments: [],
    })

    expect(await getRecord(db, recordId)).toMatchObject({
      invoiceId: null,
      invoiceNumber: null,
    })
  })

  it('returns one page at a time, with the size of the whole set', async () => {
    for (const day of ['01', '02', '03', '04', '05']) {
      await createInvoice(
        db,
        input({ issueDate: `2026-09-${day}`, dueDate: '2026-10-01' }),
        snapshots,
      )
    }

    const first = await listInvoices(db, { page: 1, perPage: 2 })
    const second = await listInvoices(db, { page: 2, perPage: 2 })

    // Newest first, so the pages walk backwards through September.
    expect(first.items.map((invoice) => invoice.issueDate)).toEqual(['2026-09-05', '2026-09-04'])
    expect(second.items.map((invoice) => invoice.issueDate)).toEqual(['2026-09-03', '2026-09-02'])
    expect(first.total).toBe(5)
  })

  it('searches the number, the client and the amount', async () => {
    const first = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, first.id, snapshots, 2026)
    await createInvoice(
      db,
      input({ clientId: otherClientId, items: [{ ...input().items[0]!, amount: '99' }] }),
      snapshots,
    )

    const found = async (search: string) => (await listInvoices(db, { ...page, search })).items

    expect(await found('INV-2026-0001')).toHaveLength(1)
    expect(await found('0001')).toHaveLength(1)
    // The client as the invoice prints it, not as the clients table spells it.
    expect(await found('northwind')).toHaveLength(2)
    // 7400.55 stored, "7,400.55" on screen: both find it.
    expect(await found('7400.55')).toHaveLength(1)
    expect(await found('7,400.55')).toHaveLength(1)
    expect(await found('99.00')).toHaveLength(1)
    expect(await found('zzz')).toHaveLength(0)
  })

  it('counts what the filters matched, not the table', async () => {
    const draft = await createInvoice(db, input(), snapshots)
    await issueInvoice(db, draft.id, snapshots, 2026)
    await createInvoice(db, input(), snapshots)
    await createInvoice(db, input(), snapshots)

    const drafts = await listInvoices(db, { page: 1, perPage: 1, status: 'draft' })

    expect(drafts.items).toHaveLength(1)
    expect(drafts.total).toBe(2)
  })
})
