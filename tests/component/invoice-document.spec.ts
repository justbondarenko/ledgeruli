import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import type { InvoiceStatus } from '#shared/schemas/invoice'
import { invoiceDocumentSchema } from '#shared/schemas/invoice'
import InvoiceDocument from '~/components/invoice/Document.vue'
import { sampleInvoice } from '~/components/invoice/sample'

const mountDocument = (status: InvoiceStatus = 'issued', provisionalNumber?: string) =>
  mountSuspended(InvoiceDocument, {
    props: { invoice: sampleInvoice(status), provisionalNumber },
  })

describe('invoice document', () => {
  it('renders the issuer, the client, every item and the total', async () => {
    const wrapper = await mountDocument()
    const text = wrapper.text()

    expect(text).toContain('Alex Example IE')
    expect(text).toContain('Tax ID: 123456789')
    expect(text).toContain('Northwind Software GmbH')
    expect(text).toContain('10119 Berlin')
    expect(text).toContain('Platform engineering — September')
    expect(text).toContain('Retainer covering delivery, review and on-call support.')
    expect(wrapper.findAll('[data-testid="invoice-item"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="invoice-total"]').text()).toBe('$ 7,400.00')
  })

  it('renders the payment details the client pays into', async () => {
    const payment = (await mountDocument()).get('[data-testid="invoice-payment"]').text()

    expect(payment).toContain('Bank of Georgia')
    expect(payment).toContain('GE29NB0000000101904917')
    expect(payment).toContain('BAGAGE22')
  })

  it('shows the issued number, and a draft number marked provisional', async () => {
    expect((await mountDocument('issued')).get('[data-testid="invoice-number"]').text()).toBe(
      'INV-2026-0007',
    )

    const draft = await mountDocument('draft', 'INV-2026-0008')
    expect(draft.get('[data-testid="invoice-number"]').text()).toBe('INV-2026-0008')
    expect(draft.text()).toContain('provisional')
  })

  it('keeps the paid stamp out of the items and the total', async () => {
    const wrapper = await mountDocument('paid')

    // A draft is not a document to act on, so covering it is the point; a paid
    // invoice is still read, so its stamp sits beside the client block.
    const stamp = wrapper.get('[data-testid="invoice-status-overlay"]')
    expect(stamp.classes()).toContain('invoice-doc__stamp')
    expect(stamp.classes()).not.toContain('invoice-doc__overlay')
    expect(stamp.element.closest('.invoice-doc__client')).not.toBeNull()
    expect(stamp.element.closest('table')).toBeNull()
  })

  it('still covers a draft and a void invoice', async () => {
    for (const status of ['draft', 'void'] as const) {
      const overlay = (await mountDocument(status)).get('[data-testid="invoice-status-overlay"]')
      expect(overlay.classes()).toContain('invoice-doc__overlay--watermark')
    }
  })

  it('renders exactly one status overlay, and none once issued', async () => {
    const overlays: Record<InvoiceStatus, string | null> = {
      draft: 'DRAFT',
      void: 'VOID',
      paid: 'PAID',
      issued: null,
    }

    for (const [status, expected] of Object.entries(overlays)) {
      const wrapper = await mountDocument(status as InvoiceStatus)
      const found = wrapper.findAll('[data-testid="invoice-status-overlay"]')

      expect(found).toHaveLength(expected ? 1 : 0)
      if (expected) expect(found[0]!.text()).toBe(expected)
    }
  })

  it('leaves the total visible when an invoice has no items yet', async () => {
    const wrapper = await mountSuspended(InvoiceDocument, {
      props: { invoice: { ...sampleInvoice('draft'), items: [], total: '0' } },
    })

    expect(wrapper.find('[data-testid="invoice-no-items"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="invoice-total"]').text()).toBe('$ 0.00')
  })

  it('renders EUR invoices in euros', async () => {
    const wrapper = await mountSuspended(InvoiceDocument, {
      props: { invoice: { ...sampleInvoice('issued'), currency: 'EUR' as const } },
    })

    expect(wrapper.get('[data-testid="invoice-total"]').text()).toBe('€ 7,400.00')
  })

  it('accepts the fixture as a valid document in every status', () => {
    for (const status of ['draft', 'issued', 'paid', 'void'] as const) {
      expect(invoiceDocumentSchema.safeParse(sampleInvoice(status)).success).toBe(true)
    }
  })
})
