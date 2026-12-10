import { describe, expect, it } from 'vitest'
import {
  clientArchiveSchema,
  clientInputSchema,
  clientListQuerySchema,
  clientUpdateSchema,
} from '#shared/schemas/client'
import { clientSnapshotSchema } from '#shared/schemas/invoice'

describe('client schema', () => {
  it('needs a legal name and nothing else', () => {
    const parsed = clientInputSchema.parse({ legalName: 'Northwind Software GmbH' })

    expect(parsed.legalName).toBe('Northwind Software GmbH')
    expect(parsed.city).toBeNull()
    expect(parsed.taxId).toBeNull()
    expect(clientInputSchema.safeParse({ city: 'Berlin' }).success).toBe(false)
    expect(clientInputSchema.safeParse({ legalName: '   ' }).success).toBe(false)
  })

  it('stores blank optional fields as null', () => {
    const parsed = clientInputSchema.parse({ legalName: 'Acme', taxId: '  ', email: '' })

    expect(parsed.taxId).toBeNull()
    expect(parsed.email).toBeNull()
  })

  it('rejects a malformed email', () => {
    expect(clientInputSchema.safeParse({ legalName: 'Acme', email: 'nope' }).success).toBe(false)
    expect(
      clientInputSchema.safeParse({ legalName: 'Acme', email: 'ap@acme.example' }).success,
    ).toBe(true)
  })

  it('treats an update as the whole field set, so a field can be cleared', () => {
    const parsed = clientUpdateSchema.parse({ legalName: 'Acme', city: '' })

    // A partial update could not express this: blank and absent both parse to
    // null, so "leave it alone" and "empty it" would be the same request.
    expect(parsed.city).toBeNull()
    expect(clientUpdateSchema.safeParse({ city: 'Berlin' }).success).toBe(false)
  })

  it('reads includeArchived from a query string, where everything is text', () => {
    expect(clientListQuerySchema.parse({}).includeArchived).toBe(false)
    expect(clientListQuerySchema.parse({ includeArchived: 'true' }).includeArchived).toBe(true)
    expect(clientListQuerySchema.parse({ includeArchived: 'false' }).includeArchived).toBe(false)
    expect(clientListQuerySchema.parse({ includeArchived: '' }).includeArchived).toBe(false)
  })

  it('requires an explicit archived flag', () => {
    expect(clientArchiveSchema.safeParse({}).success).toBe(false)
    expect(clientArchiveSchema.safeParse({ archived: false }).success).toBe(true)
  })

  it('is the same shape the invoice snapshots', () => {
    const client = clientInputSchema.parse({ legalName: 'Acme', city: 'Berlin' })

    expect(clientSnapshotSchema.safeParse(client).success).toBe(true)
  })
})
