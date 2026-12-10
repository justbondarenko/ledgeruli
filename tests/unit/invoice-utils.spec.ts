import { describe, expect, it } from 'vitest'
import { invoiceInputSchema, invoiceItemSchema, invoicePaySchema } from '#shared/schemas/invoice'
import { dueDateDefault, todayIso } from '#shared/utils/dates'
import {
  canEdit,
  canTransition,
  formatInvoiceNumber,
  invoiceTotal,
  isOverdue,
} from '#shared/utils/invoice'

const item = (amount: string) => ({
  id: crypto.randomUUID(),
  title: 'x',
  description: null,
  amount,
})

describe('invoiceTotal', () => {
  it('adds amounts without the floats that lose cents', () => {
    // 0.1 + 0.2 is the classic float failure; this has to be exactly 0.3.
    expect(invoiceTotal([item('0.1'), item('0.2')])).toBe('0.3')
    expect(invoiceTotal([item('6000'), item('1400.55')])).toBe('7400.55')
    expect(invoiceTotal([item('0.005'), item('0.005')])).toBe('0.01')
  })

  it('is zero for an empty invoice', () => {
    expect(invoiceTotal([])).toBe('0')
  })

  it('keeps precision across many items', () => {
    expect(invoiceTotal(Array.from({ length: 10 }, () => item('0.1')))).toBe('1')
  })
})

describe('dueDateDefault', () => {
  it('lands ten calendar days out', () => {
    expect(dueDateDefault('2026-09-19')).toBe('2026-09-29')
  })

  it('crosses month and year boundaries', () => {
    expect(dueDateDefault('2026-09-25')).toBe('2026-10-05')
    expect(dueDateDefault('2026-12-28')).toBe('2027-01-07')
    // 2028 is a leap year, so February has a 29th to count through.
    expect(dueDateDefault('2028-02-25')).toBe('2028-03-06')
  })
})

describe('isOverdue', () => {
  const due = '2026-09-29'

  it('is true only for an issued invoice past its due date', () => {
    expect(isOverdue({ status: 'issued', dueDate: due }, '2026-09-30')).toBe(true)
    expect(isOverdue({ status: 'issued', dueDate: due }, '2026-09-28')).toBe(false)
    // Due today is not late yet.
    expect(isOverdue({ status: 'issued', dueDate: due }, due)).toBe(false)
  })

  it('ignores drafts, paid and void invoices whatever the date', () => {
    for (const status of ['draft', 'paid', 'void'] as const) {
      expect(isOverdue({ status, dueDate: due }, '2027-01-01')).toBe(false)
    }
  })
})

describe('formatInvoiceNumber', () => {
  it('pads to four digits under the year it belongs to', () => {
    expect(formatInvoiceNumber(2026, 1)).toBe('INV-2026-0001')
    expect(formatInvoiceNumber(2026, 42)).toBe('INV-2026-0042')
    expect(formatInvoiceNumber(2027, 1234)).toBe('INV-2027-1234')
  })
})

describe('invoice schemas', () => {
  const valid = {
    clientId: '3c9e1f52-7a4b-4d61-8e02-5b7c9d1a4f63',
    bankAccountId: '9f2b4d6a-1c3e-4f58-9a2b-7c1d5e8f0a31',
    currency: 'USD',
    issueDate: '2026-09-19',
    dueDate: '2026-09-29',
    items: [item('100')],
  }

  it('accepts a complete invoice and an empty draft', () => {
    expect(invoiceInputSchema.safeParse(valid).success).toBe(true)
    expect(invoiceInputSchema.safeParse({ ...valid, items: [] }).success).toBe(true)
  })

  it('rejects a due date before the issue date, and allows the same day', () => {
    expect(invoiceInputSchema.safeParse({ ...valid, dueDate: '2026-09-18' }).success).toBe(false)
    expect(invoiceInputSchema.safeParse({ ...valid, dueDate: valid.issueDate }).success).toBe(true)
  })

  it('needs a client and a bank account', () => {
    expect(invoiceInputSchema.safeParse({ ...valid, clientId: '' }).success).toBe(false)
    expect(invoiceInputSchema.safeParse({ ...valid, bankAccountId: undefined }).success).toBe(false)
  })

  it('rejects an item with no title or a worthless amount', () => {
    expect(invoiceItemSchema.safeParse({ ...item('100'), title: '' }).success).toBe(false)
    expect(invoiceItemSchema.safeParse(item('0')).success).toBe(false)
    expect(invoiceItemSchema.safeParse(item('-5')).success).toBe(false)
  })
})

describe('canTransition', () => {
  const STATUSES = ['draft', 'issued', 'paid', 'void'] as const
  const ALLOWED = new Set(['draft>issued', 'issued>paid', 'issued>void', 'paid>issued'])

  it('allows exactly the changes an invoice is meant to make', () => {
    const actual = new Set<string>()
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        if (canTransition(from, to)) actual.add(`${from}>${to}`)
      }
    }

    expect(actual).toEqual(ALLOWED)
  })

  it('never lets an invoice stay where it is or go backwards to draft', () => {
    for (const status of STATUSES) {
      expect(canTransition(status, status)).toBe(false)
      expect(canTransition(status, 'draft')).toBe(false)
    }
  })

  it('treats void as terminal', () => {
    for (const to of STATUSES) expect(canTransition('void', to)).toBe(false)
  })
})

describe('canEdit', () => {
  it('is true for a draft and false once the client has a copy', () => {
    expect(canEdit('draft')).toBe(true)
    for (const status of ['issued', 'paid', 'void'] as const) {
      expect(canEdit(status)).toBe(false)
    }
  })
})

describe('payment schema', () => {
  const valid = { amountReceived: '1180.25', currency: 'USD', date: '2026-09-18' }

  it('accepts what landed, whatever the invoice said', () => {
    expect(invoicePaySchema.safeParse(valid).success).toBe(true)
  })

  it('refuses an amount that is not money', () => {
    expect(invoicePaySchema.safeParse({ ...valid, amountReceived: '0' }).success).toBe(false)
    expect(invoicePaySchema.safeParse({ ...valid, amountReceived: '-5' }).success).toBe(false)
    expect(invoicePaySchema.safeParse({ ...valid, amountReceived: '' }).success).toBe(false)
  })

  it('needs the date the money arrived, since the rate belongs to that day', () => {
    expect(invoicePaySchema.safeParse({ ...valid, date: undefined }).success).toBe(false)
    expect(invoicePaySchema.safeParse({ ...valid, date: '2026-02-30' }).success).toBe(false)
  })
})

describe('todayIso', () => {
  it('is the date where the person is, not in UTC', () => {
    const now = new Date()
    const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate(),
    ).padStart(2, '0')}`

    expect(todayIso()).toBe(local)
    // The two disagree for part of every day; the local one is what a person
    // means by "today" when dating a payment.
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
