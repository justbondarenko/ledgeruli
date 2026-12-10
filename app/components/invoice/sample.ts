import type { InvoiceDocument, InvoiceStatus } from '#shared/schemas/invoice'

/**
 * Fixed data for the template page and the component tests, so the layout can be
 * reviewed and asserted without creating a real invoice.
 */
export function sampleInvoice(status: InvoiceStatus = 'draft'): InvoiceDocument {
  return {
    number: status === 'draft' ? null : 'INV-2026-0007',
    status,
    issueDate: '2026-09-19',
    dueDate: '2026-09-29',
    currency: 'USD',
    total: '7400',
    items: [
      {
        id: '7c1f6f3e-4c2a-4c6b-8f1d-2a9b0c5d1e11',
        title: 'Platform engineering — September',
        description: 'Retainer covering delivery, review and on-call support.',
        amount: '6000',
      },
      {
        id: '2d8a5b41-9f3c-4de2-9a77-6b0c1e4f8a22',
        title: 'Migration workshop',
        description: null,
        amount: '1400',
      },
    ],
    issuer: {
      legalName: 'Alex Example IE',
      addressLine1: '12 Rustaveli Avenue',
      addressLine2: null,
      city: 'Tbilisi',
      postalCode: '0108',
      country: 'Georgia',
      phone: '+995 555 123 456',
      email: 'invoices@example.com',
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
      addressLine1: 'Torstraße 140',
      addressLine2: null,
      city: 'Berlin',
      postalCode: '10119',
      country: 'Germany',
      phone: null,
      email: 'ap@northwind.example',
      taxId: 'DE123456789',
    },
  }
}
