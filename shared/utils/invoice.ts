import type { InvoiceItem, InvoiceStatus } from '#shared/schemas/invoice'
import { addDecimals } from './decimal'

/**
 * The only definition of an invoice's total. The editor shows what this returns
 * and the server stores what this returns, computed from the items rather than
 * from whatever number the client sent.
 */
export function invoiceTotal(items: Pick<InvoiceItem, 'amount'>[]): string {
  return items.reduce((total, item) => addDecimals(total, item.amount), '0')
}

/** ISO dates compare as strings, so "today" is just another date to compare to. */
export function isOverdue(
  invoice: { status: InvoiceStatus; dueDate: string },
  today = new Date().toISOString().slice(0, 10),
): boolean {
  // Only an unpaid, issued invoice can be late. A draft has not been sent and a
  // paid one has been settled.
  return invoice.status === 'issued' && invoice.dueDate < today
}

/** `INV-2026-0007` — the year the invoice was issued, then its place in it. */
export function formatInvoiceNumber(year: number, seq: number): string {
  return `INV-${year}-${String(seq).padStart(4, '0')}`
}

/**
 * Every status change an invoice is allowed to make. Both the API guards and the
 * UI read this, so a button that exists and a request that succeeds cannot
 * disagree about what is possible.
 */
const TRANSITIONS: Record<InvoiceStatus, InvoiceStatus[]> = {
  // Deleting a draft is not a status change; it is the absence of one.
  draft: ['issued'],
  issued: ['paid', 'void'],
  // Unpaying returns an invoice to the state it was in before the money landed.
  paid: ['issued'],
  // A void invoice stays void. It was sent, and then it was withdrawn.
  void: [],
}

export function canTransition(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return TRANSITIONS[from].includes(to)
}

export function canEdit(status: InvoiceStatus): boolean {
  return status === 'draft'
}
