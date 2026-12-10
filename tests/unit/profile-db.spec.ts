// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { D1Database } from '../../server/utils/bindings'
import {
  createBankAccount,
  deleteBankAccount,
  getProfile,
  listBankAccounts,
  saveProfile,
  updateBankAccount,
} from '../../server/db/profile'
import { createTestDb } from '../helpers/d1'

const MIGRATION = 'migrations/0003_create_profile_and_bank_accounts.sql'

const profileValues = {
  legalName: 'Alex Example IE',
  addressLine1: '12 Rustaveli Ave',
  addressLine2: null,
  city: 'Tbilisi',
  postalCode: '0108',
  country: 'Georgia',
  phone: null,
  email: 'invoices@example.com',
  taxId: '123456789',
}

const accountValues = {
  label: 'Bank of Georgia USD',
  beneficiary: 'Alex Example',
  bankName: 'Bank of Georgia',
  iban: 'GE29NB0000000101904917',
  swift: 'BAGAGE22',
}

describe('profile storage', () => {
  let db: D1Database

  beforeEach(() => {
    db = createTestDb([MIGRATION])
  })

  it('returns null until the business data is filled in', async () => {
    expect(await getProfile(db)).toBeNull()
  })

  it('round-trips every field and overwrites the single row on re-save', async () => {
    await saveProfile(db, profileValues)
    expect(await getProfile(db)).toMatchObject(profileValues)

    await saveProfile(db, { ...profileValues, city: 'Batumi', phone: '+995555123456' })

    const stored = await getProfile(db)
    expect(stored).toMatchObject({ city: 'Batumi', phone: '+995555123456' })
    // Upsert, not insert: a second row would break the one-business assumption.
    expect(await listProfileRows(db)).toBe(1)
  })
})

async function listProfileRows(db: D1Database) {
  const row = await db.prepare('SELECT COUNT(*) AS count FROM profile').first<{ count: number }>()
  return row?.count ?? 0
}

describe('bank accounts', () => {
  let db: D1Database

  beforeEach(() => {
    db = createTestDb([MIGRATION])
  })

  it('makes the first account the default even when not asked', async () => {
    const account = await createBankAccount(db, accountValues)
    expect(account.isDefault).toBe(true)
  })

  it('keeps exactly one default when another account is promoted', async () => {
    const first = await createBankAccount(db, accountValues)
    const second = await createBankAccount(db, { ...accountValues, label: 'TBC EUR' })
    expect(second.isDefault).toBe(false)

    await updateBankAccount(db, second.id, { isDefault: true })

    const accounts = await listBankAccounts(db)
    expect(accounts.filter((account) => account.isDefault)).toHaveLength(1)
    expect(accounts.find((account) => account.isDefault)?.id).toBe(second.id)
    expect(accounts.find((account) => account.id === first.id)?.isDefault).toBe(false)
  })

  it('creates an account as the default when asked, demoting the previous one', async () => {
    const first = await createBankAccount(db, accountValues)
    const second = await createBankAccount(db, {
      ...accountValues,
      label: 'TBC EUR',
      isDefault: true,
    })

    expect(second.isDefault).toBe(true)
    const accounts = await listBankAccounts(db)
    expect(accounts.find((account) => account.id === first.id)?.isDefault).toBe(false)
    expect(accounts.filter((account) => account.isDefault)).toHaveLength(1)
  })

  it('updates fields without disturbing the default', async () => {
    const account = await createBankAccount(db, accountValues)
    const updated = await updateBankAccount(db, account.id, { label: 'BoG main' })

    expect(updated).toMatchObject({ label: 'BoG main', isDefault: true })
    expect(await listBankAccounts(db)).toHaveLength(1)
  })

  it('refuses to delete the last remaining account', async () => {
    const account = await createBankAccount(db, accountValues)

    expect(await deleteBankAccount(db, account.id)).toBe('last_account')
    expect(await listBankAccounts(db)).toHaveLength(1)
  })

  it('promotes another account when the default is deleted', async () => {
    const first = await createBankAccount(db, accountValues)
    await createBankAccount(db, { ...accountValues, label: 'TBC EUR' })

    expect(await deleteBankAccount(db, first.id)).toBe('deleted')

    const accounts = await listBankAccounts(db)
    expect(accounts).toHaveLength(1)
    expect(accounts[0]!.isDefault).toBe(true)
  })

  it('reports a missing account rather than throwing', async () => {
    expect(await deleteBankAccount(db, crypto.randomUUID())).toBe('not_found')
    expect(await updateBankAccount(db, crypto.randomUUID(), { label: 'x' })).toBeNull()
  })
})
