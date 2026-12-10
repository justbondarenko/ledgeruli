import { describe, expect, it } from 'vitest'
import {
  bankAccountInputSchema,
  bankAccountUpdateSchema,
  profileInputSchema,
} from '#shared/schemas/profile'

const profile = {
  legalName: 'Alex Example IE',
  addressLine1: '12 Rustaveli Ave',
  city: 'Tbilisi',
  country: 'Georgia',
  taxId: '123456789',
}

const account = {
  label: 'Bank of Georgia USD',
  beneficiary: 'Alex Example',
  bankName: 'Bank of Georgia',
  iban: 'GE29NB0000000101904917',
  swift: 'BAGAGE22',
}

describe('profile schema', () => {
  it('accepts the minimum an invoice needs and nulls the rest', () => {
    const parsed = profileInputSchema.parse(profile)

    expect(parsed).toMatchObject(profile)
    expect(parsed.addressLine2).toBeNull()
    expect(parsed.postalCode).toBeNull()
    expect(parsed.phone).toBeNull()
    expect(parsed.email).toBeNull()
  })

  it('treats a blank optional field as absent', () => {
    expect(profileInputSchema.parse({ ...profile, phone: '   ' }).phone).toBeNull()
  })

  it('rejects a missing tax id', () => {
    expect(profileInputSchema.safeParse({ ...profile, taxId: '' }).success).toBe(false)
    expect(profileInputSchema.safeParse({ ...profile, taxId: undefined }).success).toBe(false)
  })

  it('rejects a missing legal name, address, city or country', () => {
    for (const field of ['legalName', 'addressLine1', 'city', 'country'] as const) {
      expect(profileInputSchema.safeParse({ ...profile, [field]: '' }).success).toBe(false)
    }
  })

  it('rejects a malformed email but allows none at all', () => {
    expect(profileInputSchema.safeParse({ ...profile, email: 'not-an-email' }).success).toBe(false)
    expect(profileInputSchema.safeParse({ ...profile, email: '' }).success).toBe(true)
  })
})

describe('bank account schema', () => {
  it('stores the IBAN and SWIFT compacted and upper-cased', () => {
    const parsed = bankAccountInputSchema.parse({
      ...account,
      iban: 'ge29 nb00 0000 0101 9049 17',
      swift: 'bagage22',
    })

    expect(parsed.iban).toBe('GE29NB0000000101904917')
    expect(parsed.swift).toBe('BAGAGE22')
  })

  it('rejects an IBAN or SWIFT that could not be paid into', () => {
    expect(bankAccountInputSchema.safeParse({ ...account, iban: 'GE29' }).success).toBe(false)
    expect(bankAccountInputSchema.safeParse({ ...account, iban: '29NB000000010190' }).success).toBe(
      false,
    )
    expect(bankAccountInputSchema.safeParse({ ...account, swift: 'BAG22' }).success).toBe(false)
  })

  it('requires every payment field', () => {
    for (const field of ['label', 'beneficiary', 'bankName'] as const) {
      expect(bankAccountInputSchema.safeParse({ ...account, [field]: '' }).success).toBe(false)
    }
  })

  it('rejects an update with no fields', () => {
    expect(bankAccountUpdateSchema.safeParse({}).success).toBe(false)
    expect(bankAccountUpdateSchema.safeParse({ isDefault: true }).success).toBe(true)
  })
})
