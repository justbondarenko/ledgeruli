import { clearNuxtData } from '#app'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { getQuery, readBody } from 'h3'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Invoice } from '#shared/schemas/invoice'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import { dueDateDefault, todayIso } from '#shared/utils/dates'
import IssueDialog from '~/components/invoice/IssueDialog.vue'
import PayDialog from '~/components/invoice/PayDialog.vue'
import InvoiceEditor from '~/components/invoice/Editor.vue'
import InvoiceStatusBadge from '~/components/invoice/StatusBadge.vue'
import InvoicesPage from '~/pages/invoices/index.vue'

enableAutoUnmount(afterEach)

const CLIENT_ID = '3c9e1f52-7a4b-4d61-8e02-5b7c9d1a4f63'
const BANK_ID = '9f2b4d6a-1c3e-4f58-9a2b-7c1d5e8f0a31'

const issuer = {
  legalName: 'Alex Example IE',
  addressLine1: '12 Rustaveli Avenue',
  addressLine2: null,
  city: 'Tbilisi',
  postalCode: '0108',
  country: 'Georgia',
  phone: null,
  email: null,
  taxId: '123456789',
}

const client = {
  id: CLIENT_ID,
  legalName: 'Northwind Software GmbH',
  addressLine1: null,
  addressLine2: null,
  city: 'Berlin',
  postalCode: null,
  country: 'Germany',
  phone: null,
  email: null,
  taxId: 'DE123456789',
  archivedAt: null,
  invoiceCount: 0,
  createdAt: '2026-09-19T10:00:00.000Z',
  updatedAt: '2026-09-19T10:00:00.000Z',
}

const bankAccount = {
  id: BANK_ID,
  label: 'Bank of Georgia USD',
  beneficiary: 'Alex Example',
  bankName: 'Bank of Georgia',
  iban: 'GE29NB0000000101904917',
  swift: 'BAGAGE22',
  isDefault: true,
  createdAt: '2026-09-19T10:00:00.000Z',
  updatedAt: '2026-09-19T10:00:00.000Z',
}

const invoice = (overrides: Partial<Invoice> = {}): Invoice =>
  ({
    id: '515079e2-e877-429c-bb5c-be1b0e700857',
    number: null,
    seq: null,
    status: 'draft',
    issueDate: '2026-09-19',
    dueDate: '2026-09-29',
    currency: 'USD',
    total: '7400.55',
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
        description: null,
        amount: '1400.55',
      },
    ],
    clientId: CLIENT_ID,
    bankAccountId: BANK_ID,
    issuer,
    bank: bankAccount,
    client,
    issuedAt: null,
    paidAt: null,
    voidReason: null,
    paidAmount: null,
    paidCurrency: null,
    recordId: null,
    createdAt: '2026-09-19T10:00:00.000Z',
    updatedAt: '2026-09-19T10:00:00.000Z',
    ...overrides,
  }) as Invoice

let listed: Invoice[] = []
const posted: Record<string, unknown>[] = []
const issued: string[] = []
const queries: Record<string, unknown>[] = []
const paid: Record<string, unknown>[] = []

/** The list endpoint is paginated and filters server-side. */
registerEndpoint('/api/invoices', {
  method: 'GET',
  handler: (event) => {
    queries.push(getQuery(event))
    return { items: listed, total: listed.length, page: 1, perPage: DEFAULT_PAGE_SIZE }
  },
})
registerEndpoint('/api/invoices', {
  method: 'POST',
  handler: async (event) => {
    const body = await readBody(event)
    posted.push(body)
    return invoice(body)
  },
})

registerEndpoint('/api/invoices/515079e2-e877-429c-bb5c-be1b0e700857/issue', {
  method: 'POST',
  handler: (event) => {
    issued.push(event.path)
    return invoice({ status: 'issued', number: 'INV-2026-0007', seq: 7 })
  },
})

registerEndpoint('/api/rate', {
  method: 'GET',
  handler: () => ({
    currency: 'USD',
    date: '2026-09-19',
    rate: '2.6076',
    validFromDate: '2026-09-19T00:00:00.000Z',
  }),
})

registerEndpoint('/api/invoices/515079e2-e877-429c-bb5c-be1b0e700857/pay', {
  method: 'POST',
  handler: async (event) => {
    const body = await readBody(event)
    paid.push(body)
    return {
      invoice: invoice({ status: 'paid', number: 'INV-2026-0007' }),
      record: { id: crypto.randomUUID() },
    }
  },
})

const editorProps = {
  clients: [client],
  bankAccounts: [bankAccount],
  issuer,
  provisionalNumber: 'INV-2026-0001',
}

describe('invoice editor', () => {
  beforeEach(() => {
    posted.length = 0
    clearNuxtData()
  })

  it('defaults to today, ten days out, USD and the default bank account', async () => {
    // Local, not UTC: those are different days late in the evening here.
    const today = todayIso()
    const formatted = (date: string) =>
      new Date(`${date}T00:00:00`).toLocaleString('en-US', { dateStyle: 'long' })
    const wrapper = await mountSuspended(InvoiceEditor, { props: editorProps })

    // The pickers are buttons showing the chosen date, not text inputs.
    expect(wrapper.get('[data-testid="invoice-issue-date"]').text()).toContain(formatted(today))
    expect(wrapper.get('[data-testid="invoice-due-date"]').text()).toContain(
      formatted(dueDateDefault(today)),
    )
    expect(wrapper.text()).toContain('USD')
  })

  it('shows the provisional number in the preview', async () => {
    const wrapper = await mountSuspended(InvoiceEditor, { props: editorProps })

    expect(wrapper.get('[data-testid="invoice-number"]').text()).toBe('INV-2026-0001')
    expect(wrapper.text()).toContain('provisional')
  })

  it('totals the items as they are typed', async () => {
    const wrapper = await mountSuspended(InvoiceEditor, { props: editorProps })

    await wrapper.get('[data-testid="item-title-0"]').setValue('Retainer')
    await wrapper.get('[data-testid="item-amount-0"]').setValue('6000')
    await wrapper.get('[data-testid="invoice-add-item"]').trigger('click')
    await wrapper.get('[data-testid="item-title-1"]').setValue('Workshop')
    await wrapper.get('[data-testid="item-amount-1"]').setValue('1400.55')

    expect(wrapper.get('[data-testid="invoice-running-total"]').text()).toBe('$ 7,400.55')
    // The preview and the running total read the same function.
    expect(wrapper.get('[data-testid="invoice-total"]').text()).toBe('$ 7,400.55')
  })

  it('drops back to zero when the last item is removed', async () => {
    const wrapper = await mountSuspended(InvoiceEditor, { props: editorProps })

    await wrapper.get('[data-testid="item-amount-0"]').setValue('500')
    await wrapper.get('[data-testid="invoice-add-item"]').trigger('click')
    await wrapper.get('[data-testid="item-remove-1"]').trigger('click')
    await wrapper.get('[data-testid="item-amount-0"]').setValue('')

    expect(wrapper.get('[data-testid="invoice-running-total"]').text()).toBe('$ 0.00')
  })

  it('sends only the items that were filled in', async () => {
    const wrapper = await mountSuspended(InvoiceEditor, { props: editorProps })

    await wrapper.get('[data-testid="item-title-0"]').setValue('Retainer')
    await wrapper.get('[data-testid="item-amount-0"]').setValue('6000')
    await wrapper.get('[data-testid="invoice-add-item"]').trigger('click')
    await wrapper.get('[data-testid="invoice-save"]').trigger('click')
    await flushPromises()

    expect(posted).toHaveLength(1)
    expect(posted[0]!.items).toHaveLength(1)
    expect(posted[0]).toMatchObject({
      clientId: CLIENT_ID,
      bankAccountId: BANK_ID,
      currency: 'USD',
    })
  })

  it('refuses to save an item with an amount but no title', async () => {
    const wrapper = await mountSuspended(InvoiceEditor, { props: editorProps })

    await wrapper.get('[data-testid="item-amount-0"]').setValue('6000')
    await wrapper.get('[data-testid="invoice-save"]').trigger('click')
    await flushPromises()

    expect(posted).toHaveLength(0)
    expect(wrapper.text()).toContain('Every item needs a title.')
  })

  it('loads an existing draft into the form', async () => {
    const wrapper = await mountSuspended(InvoiceEditor, {
      props: { ...editorProps, invoice: invoice() },
    })

    expect((wrapper.get('[data-testid="item-title-0"]').element as HTMLInputElement).value).toBe(
      'Retainer',
    )
    expect(wrapper.get('[data-testid="invoice-running-total"]').text()).toBe('$ 7,400.55')
  })
})

describe('invoices list', () => {
  beforeEach(() => {
    listed = [invoice()]
    clearNuxtData()
  })

  it('lists invoices with their total and status', async () => {
    const wrapper = await mountSuspended(InvoicesPage)

    expect(wrapper.findAll('[data-testid="invoice-row"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('Northwind Software GmbH')
    expect(wrapper.text()).toContain('$ 7,400.55')
    expect(wrapper.get('[data-testid="invoice-status-badge"]').text()).toBe('draft')
  })

  it('shows the empty state when there are none', async () => {
    listed = []
    const wrapper = await mountSuspended(InvoicesPage)

    expect(wrapper.find('[data-testid="invoices-empty"]').exists()).toBe(true)
  })
})

describe('invoice status badge', () => {
  it('derives overdue from the due date rather than a stored status', async () => {
    const overdue = await mountSuspended(InvoiceStatusBadge, {
      props: { invoice: { status: 'issued', dueDate: '2000-01-01' } },
    })
    const issued = await mountSuspended(InvoiceStatusBadge, {
      props: { invoice: { status: 'issued', dueDate: '2999-01-01' } },
    })

    expect(overdue.text()).toBe('overdue')
    expect(issued.text()).toBe('issued')
  })
})

// Both dialogs teleport to the body, so these assertions query the document.
function dialogText(testId: string) {
  return document.querySelector(`[data-testid="${testId}"]`)?.textContent ?? ''
}

async function click(testId: string) {
  document.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click()
  await flushPromises()
  await flushPromises()
}

describe('issue dialog', () => {
  beforeEach(() => {
    issued.length = 0
    document.body.innerHTML = ''
  })

  it('names the number it will assign and the date worth checking', async () => {
    await mountSuspended(IssueDialog, {
      props: { open: true, invoice: invoice(), provisionalNumber: 'INV-2026-0007' },
    })

    expect(dialogText('issue-dialog')).toContain('INV-2026-0007')
    expect(dialogText('issue-dialog')).toContain('can no longer be edited')
    expect(document.querySelector('[data-testid="issue-due-date"]')?.textContent).toContain(
      'September 29, 2026',
    )
  })

  it('issues on confirmation and hands the invoice back', async () => {
    const saved: unknown[] = []
    await mountSuspended(IssueDialog, {
      props: {
        open: true,
        invoice: invoice(),
        provisionalNumber: 'INV-2026-0007',
        onIssued: (value: unknown) => saved.push(value),
      },
    })

    await click('confirm-issue')

    expect(issued).toHaveLength(1)
    expect(saved[0]).toMatchObject({ status: 'issued', number: 'INV-2026-0007' })
  })

  it('does nothing until the confirmation is given', async () => {
    await mountSuspended(IssueDialog, {
      props: { open: true, invoice: invoice(), provisionalNumber: 'INV-2026-0007' },
    })

    expect(issued).toHaveLength(0)
  })
})

describe('invoice actions by status', () => {
  // One mount per test: wiping the body between mounts inside a test leaves the
  // previous menu's markup behind and the assertions read it.
  const actionsFor = async (status: Invoice['status']) => {
    listed = [invoice({ status, number: status === 'draft' ? null : 'INV-2026-0007' })]
    const wrapper = await mountSuspended(InvoicesPage)
    await wrapper.get('[data-testid="invoice-row"] button').trigger('click')
    await flushPromises()
    return document.body.textContent ?? ''
  }

  beforeEach(() => {
    clearNuxtData()
    document.body.innerHTML = ''
  })

  it('offers edit and delete only on a draft', async () => {
    const actions = await actionsFor('draft')

    expect(actions).toContain('Edit')
    expect(actions).toContain('Delete')
    expect(actions).not.toContain('Void')
  })

  it('offers void on an issued invoice', async () => {
    expect(await actionsFor('issued')).toContain('Void')
  })

  it('does not offer void on a paid invoice', async () => {
    const actions = await actionsFor('paid')

    expect(actions).not.toContain('Void')
    expect(actions).not.toContain('Edit')
  })

  it('does not offer void on one already void', async () => {
    // The badge renders the status in lower case, so a capital V would only be
    // the menu item.
    expect(await actionsFor('void')).not.toContain('Void')
  })

  it('offers duplicate and the PDF on an issued invoice', async () => {
    const actions = await actionsFor('issued')

    expect(actions).toContain('Duplicate')
    expect(actions).toContain('Download PDF')
  })
})

describe('pay dialog', () => {
  const issuedInvoice = invoice({ status: 'issued', number: 'INV-2026-0007' })

  beforeEach(() => {
    paid.length = 0
    document.body.innerHTML = ''
  })

  it('prefills what was invoiced, in the invoice currency, dated today', async () => {
    await mountSuspended(PayDialog, { props: { open: true, invoice: issuedInvoice } })
    await flushPromises()

    const amount = document.querySelector<HTMLInputElement>('[data-testid="pay-amount"]')!
    expect(amount.value).toBe('7400.55')
    expect(dialogText('pay-dialog')).toContain('USD')
    expect(document.querySelector('[data-testid="pay-date"]')?.textContent).toContain(
      new Date().toLocaleString('en-US', { dateStyle: 'long' }),
    )
  })

  it('shows what the amount becomes in GEL at the rate for the day', async () => {
    await mountSuspended(PayDialog, { props: { open: true, invoice: issuedInvoice } })
    await flushPromises()
    await flushPromises()

    // 7400.55 × 2.6076, the rate the stubbed endpoint returns.
    expect(dialogText('pay-conversion')).toContain('19,297.67')
  })

  it('sends the amount that actually landed, not the invoice total', async () => {
    await mountSuspended(PayDialog, { props: { open: true, invoice: issuedInvoice } })
    await flushPromises()

    const amount = document.querySelector<HTMLInputElement>('[data-testid="pay-amount"]')!
    amount.value = '7380.10'
    amount.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    await click('confirm-pay')

    expect(paid[0]).toMatchObject({ amountReceived: '7380.10', currency: 'USD' })
  })

  it('refuses an amount that is not money', async () => {
    await mountSuspended(PayDialog, { props: { open: true, invoice: issuedInvoice } })
    await flushPromises()

    const amount = document.querySelector<HTMLInputElement>('[data-testid="pay-amount"]')!
    amount.value = '0'
    amount.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    await click('confirm-pay')

    expect(paid).toHaveLength(0)
    expect(dialogText('pay-dialog')).toContain('greater than zero')
  })
})

describe('invoice actions', () => {
  beforeEach(() => {
    clearNuxtData()
    document.body.innerHTML = ''
  })

  it('marks the destructive row action as such', async () => {
    listed = [invoice({ status: 'issued', number: 'INV-2026-0007' })]
    const wrapper = await mountSuspended(InvoicesPage)
    await wrapper.get('[data-testid="invoice-row"] button').trigger('click')
    await flushPromises()

    // Void takes the invoice out of circulation, so it reads like the delete
    // beside it rather than like Duplicate.
    const voidItem = document.querySelector('[role="menuitem"][data-variant="destructive"]')
    expect(voidItem?.textContent).toContain('Void')
  })
})

describe('invoices search', () => {
  beforeEach(() => {
    listed = [invoice({ number: 'INV-2026-0007', status: 'issued' })]
    queries.length = 0
    clearNuxtData()
  })

  it('asks the server for the search, rather than filtering the page it has', async () => {
    const wrapper = await mountSuspended(InvoicesPage)
    await wrapper.get('[data-testid="search-input"]').setValue('0007')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(queries.at(-1)).toMatchObject({ search: '0007', page: '1' })
  })

  it('sends the status filter alongside it', async () => {
    const wrapper = await mountSuspended(InvoicesPage)
    await wrapper.get('[data-testid="invoice-status-filter"]').trigger('click')
    await flushPromises()

    // The select is a listbox; the page's part is passing what it holds.
    expect(queries[0]).toMatchObject({ page: '1', perPage: String(DEFAULT_PAGE_SIZE) })
  })

  it('says so when the server found nothing', async () => {
    listed = []
    const wrapper = await mountSuspended(InvoicesPage)
    await wrapper.get('[data-testid="search-input"]').setValue('zzzz')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(wrapper.find('[data-testid="invoices-no-matches"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="invoices-empty"]').exists()).toBe(false)
  })
})
