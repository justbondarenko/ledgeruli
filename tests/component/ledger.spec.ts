import { clearNuxtData } from '#app'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { addDecimals } from '#shared/utils/decimal'
import { beforeEach, describe, expect, it } from 'vitest'
import LedgerPage from '~/pages/ledger.vue'
import LedgerTable from '~/components/ledger/Table.vue'

const testRecords = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    date: '2026-09-18',
    amount: '100',
    currency: 'USD' as const,
    rate: '2.6076',
    rateValidFrom: '2026-09-18T00:00:00.000Z',
    gelAmount: '260.76',
    notes: 'Consulting invoice',
    attachments: [
      {
        id: '22222222-2222-2222-2222-222222222222',
        filename: 'invoice.pdf',
        contentType: 'application/pdf',
        size: 1024,
      },
    ],
    createdAt: '2026-09-18T10:00:00.000Z',
    updatedAt: '2026-09-18T10:00:00.000Z',
  },
]

let currentRecords = testRecords

/** A page of records, with the period's totals alongside them. */
registerEndpoint('/api/records', {
  method: 'GET',
  handler: () => ({
    items: currentRecords,
    total: currentRecords.length,
    page: 1,
    perPage: 15,
    totals: currentRecords.reduce(
      (running, record) => ({
        totalUsd:
          record.currency === 'USD'
            ? addDecimals(running.totalUsd, record.amount)
            : running.totalUsd,
        totalEur:
          record.currency === 'EUR'
            ? addDecimals(running.totalEur, record.amount)
            : running.totalEur,
        totalGel: addDecimals(running.totalGel, record.gelAmount),
        hasEur: running.hasEur || record.currency === 'EUR',
      }),
      { totalUsd: '0', totalEur: '0', totalGel: '0', hasEur: false },
    ),
  }),
})

registerEndpoint('/api/record-months', {
  method: 'GET',
  handler: () => [...new Set(currentRecords.map((record) => record.date.slice(0, 7)))],
})

registerEndpoint('/api/rate', {
  method: 'GET',
  handler: () => ({
    date: '2026-09-18',
    currency: 'USD',
    rate: '2.6076',
    validFromDate: '2026-09-18T00:00:00.000Z',
  }),
})

beforeEach(() => {
  clearNuxtData()
})

describe('ledger page', () => {
  it('renders records in table and cards', async () => {
    currentRecords = testRecords
    const page = await mountSuspended(LedgerPage)
    await flushPromises()

    expect(page.find('[data-testid="desktop-ledger-table"]').exists()).toBe(true)
    expect(page.find('[data-testid="mobile-ledger-cards"]').exists()).toBe(true)
    expect(page.text()).toContain('September 18, 2026')
    expect(page.text()).toContain('$ 100.00')
    expect(page.text()).toContain('₾ 260.76')
    expect(page.text()).toContain('Consulting invoice')
  })

  it('sums the fetched records into the overview cards', async () => {
    currentRecords = [
      ...testRecords,
      {
        ...testRecords[0]!,
        id: '33333333-3333-3333-3333-333333333333',
        amount: '50.5',
        currency: 'EUR' as const,
        gelAmount: '150.25',
      },
    ]
    const page = await mountSuspended(LedgerPage)
    await flushPromises()

    const overview = page.find('[data-testid="ledger-overview"]')
    expect(overview.exists()).toBe(true)
    expect(overview.find('[data-testid="card-transactions"]').text()).toContain('2')
    expect(overview.find('[data-testid="card-usd"]').text()).toContain('100.00')
    expect(overview.find('[data-testid="card-eur"]').text()).toContain('50.50')
    expect(overview.find('[data-testid="card-gel"]').text()).toContain('411.01')
    expect(overview.find('[data-testid="card-tax"]').exists()).toBe(false)
  })

  it('renders empty state when there are no records', async () => {
    currentRecords = []
    const page = await mountSuspended(LedgerPage)
    await flushPromises()

    expect(page.find('[data-testid="ledger-empty"]').exists()).toBe(true)
    expect(page.text()).toContain('No records found')
  })

  it('opens add record dialog when Add Record is clicked', async () => {
    const page = await mountSuspended(LedgerPage)
    await flushPromises()

    await page.find('[data-testid="add-record-button"]').trigger('click')
    await flushPromises()

    expect(document.body.querySelector('[data-testid="create-dialog"]')).not.toBeNull()
  })

  it('opens view details dialog when record row is clicked', async () => {
    currentRecords = testRecords
    const page = await mountSuspended(LedgerPage)
    await flushPromises()

    const row = page.find('[data-testid="record-row"]')
    await row.trigger('click')
    await flushPromises()

    expect(document.body.querySelector('[data-testid="view-dialog"]')).not.toBeNull()
  })
})

describe('records made by an invoice', () => {
  // The dropdown's items only exist once it is open, and they teleport to the
  // body, so the menu is read from the document rather than the wrapper.
  async function menuFor(record: (typeof testRecords)[number]) {
    document.body.innerHTML = ''
    const wrapper = await mountSuspended(LedgerTable, { props: { records: [record] } })
    await wrapper.get('[data-testid="record-row"] button').trigger('click')
    await flushPromises()
    return document.body.textContent ?? ''
  }

  it('offers the invoice on a record that came from one', async () => {
    const menu = await menuFor({
      ...testRecords[0]!,
      invoiceId: '44444444-4444-4444-8444-444444444444',
      invoiceNumber: 'INV-2026-0007',
    })

    expect(menu).toContain('View invoice INV-2026-0007')
  })

  it('offers nothing of the sort on an ordinary record', async () => {
    const menu = await menuFor({ ...testRecords[0]!, invoiceId: null, invoiceNumber: null })

    expect(menu).toContain('Edit')
    expect(menu).not.toContain('View invoice')
  })
})
