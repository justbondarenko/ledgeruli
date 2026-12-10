import type {
  BankAccount,
  BankAccountInput,
  BankAccountUpdate,
  Profile,
  ProfileInput,
} from '#shared/schemas/profile'
import { bankAccountSchema, profileSchema } from '#shared/schemas/profile'
import type { D1Database } from '../utils/bindings'

interface ProfileRow {
  legal_name: string
  address_line1: string
  address_line2: string | null
  city: string
  postal_code: string | null
  country: string
  phone: string | null
  email: string | null
  tax_id: string
  updated_at: string
}

interface BankAccountRow {
  id: string
  label: string
  beneficiary: string
  bank_name: string
  iban: string
  swift: string
  is_default: number
  created_at: string
  updated_at: string
}

const PROFILE_COLUMNS = `legal_name, address_line1, address_line2, city, postal_code, country, phone, email, tax_id, updated_at`
const BANK_COLUMNS = `id, label, beneficiary, bank_name, iban, swift, is_default, created_at, updated_at`

function toProfile(row: ProfileRow): Profile {
  return profileSchema.parse({
    legalName: row.legal_name,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    postalCode: row.postal_code,
    country: row.country,
    phone: row.phone,
    email: row.email,
    taxId: row.tax_id,
    updatedAt: row.updated_at,
  })
}

function toBankAccount(row: BankAccountRow): BankAccount {
  return bankAccountSchema.parse({
    id: row.id,
    label: row.label,
    beneficiary: row.beneficiary,
    bankName: row.bank_name,
    iban: row.iban,
    swift: row.swift,
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  })
}

/** Null means the business data has not been filled in yet, not an error. */
export async function getProfile(db: D1Database): Promise<Profile | null> {
  const row = await db
    .prepare(`SELECT ${PROFILE_COLUMNS} FROM profile WHERE id = 1`)
    .first<ProfileRow>()

  return row ? toProfile(row) : null
}

export async function saveProfile(db: D1Database, values: ProfileInput): Promise<Profile> {
  const updatedAt = new Date().toISOString()

  await db
    .prepare(
      `INSERT INTO profile
        (id, legal_name, address_line1, address_line2, city, postal_code, country, phone, email, tax_id, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         legal_name = excluded.legal_name,
         address_line1 = excluded.address_line1,
         address_line2 = excluded.address_line2,
         city = excluded.city,
         postal_code = excluded.postal_code,
         country = excluded.country,
         phone = excluded.phone,
         email = excluded.email,
         tax_id = excluded.tax_id,
         updated_at = excluded.updated_at`,
    )
    .bind(
      values.legalName,
      values.addressLine1,
      values.addressLine2,
      values.city,
      values.postalCode,
      values.country,
      values.phone,
      values.email,
      values.taxId,
      updatedAt,
    )
    .run()

  return profileSchema.parse({ ...values, updatedAt })
}

export async function listBankAccounts(db: D1Database): Promise<BankAccount[]> {
  const result = await db
    .prepare(`SELECT ${BANK_COLUMNS} FROM bank_accounts ORDER BY is_default DESC, label ASC`)
    .all<BankAccountRow>()

  return (result.results ?? []).map(toBankAccount)
}

export async function getBankAccount(db: D1Database, id: string): Promise<BankAccount | null> {
  const row = await db
    .prepare(`SELECT ${BANK_COLUMNS} FROM bank_accounts WHERE id = ?`)
    .bind(id)
    .first<BankAccountRow>()

  return row ? toBankAccount(row) : null
}

async function countBankAccounts(db: D1Database): Promise<number> {
  const row = await db
    .prepare(`SELECT COUNT(*) AS count FROM bank_accounts`)
    .first<{ count: number }>()

  return row?.count ?? 0
}

/**
 * The partial unique index rejects a second default row, so a promotion always
 * clears the old default first, in the same batch.
 */
function promoteStatements(db: D1Database, id: string, updatedAt: string) {
  return [
    db
      .prepare(`UPDATE bank_accounts SET is_default = 0, updated_at = ? WHERE is_default = 1`)
      .bind(updatedAt),
    db.prepare(`UPDATE bank_accounts SET is_default = 1 WHERE id = ?`).bind(id),
  ]
}

export async function createBankAccount(
  db: D1Database,
  values: BankAccountInput,
): Promise<BankAccount> {
  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()
  // The first account is the default whether or not the caller asked: an invoice
  // needs one, and there is nothing else to fall back to.
  const isDefault = values.isDefault === true || (await countBankAccounts(db)) === 0

  const statements = [
    db
      .prepare(
        `INSERT INTO bank_accounts
          (id, label, beneficiary, bank_name, iban, swift, is_default, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .bind(
        id,
        values.label,
        values.beneficiary,
        values.bankName,
        values.iban,
        values.swift,
        createdAt,
        createdAt,
      ),
    ...(isDefault ? promoteStatements(db, id, createdAt) : []),
  ]

  await db.batch(statements)

  return bankAccountSchema.parse({ ...values, id, isDefault, createdAt, updatedAt: createdAt })
}

export async function updateBankAccount(
  db: D1Database,
  id: string,
  values: BankAccountUpdate,
): Promise<BankAccount | null> {
  const existing = await getBankAccount(db, id)
  if (!existing) return null

  const updatedAt = new Date().toISOString()
  const next = {
    label: values.label ?? existing.label,
    beneficiary: values.beneficiary ?? existing.beneficiary,
    bankName: values.bankName ?? existing.bankName,
    iban: values.iban ?? existing.iban,
    swift: values.swift ?? existing.swift,
  }

  // Demoting the only default would leave the app with none, so isDefault: false
  // on the current default is ignored — promote another account instead.
  const promoting = values.isDefault === true && !existing.isDefault

  await db.batch([
    db
      .prepare(
        `UPDATE bank_accounts
         SET label = ?, beneficiary = ?, bank_name = ?, iban = ?, swift = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(next.label, next.beneficiary, next.bankName, next.iban, next.swift, updatedAt, id),
    ...(promoting ? promoteStatements(db, id, updatedAt) : []),
  ])

  return bankAccountSchema.parse({
    ...next,
    id,
    isDefault: existing.isDefault || promoting,
    createdAt: existing.createdAt,
    updatedAt,
  })
}

export type DeleteBankAccountResult = 'deleted' | 'not_found' | 'last_account'

export async function deleteBankAccount(
  db: D1Database,
  id: string,
): Promise<DeleteBankAccountResult> {
  const existing = await getBankAccount(db, id)
  if (!existing) return 'not_found'
  // An invoice cannot be issued without somewhere to be paid into.
  if ((await countBankAccounts(db)) === 1) return 'last_account'

  await db.prepare(`DELETE FROM bank_accounts WHERE id = ?`).bind(id).run()

  if (existing.isDefault) {
    const next = await db
      .prepare(`SELECT id FROM bank_accounts ORDER BY created_at ASC LIMIT 1`)
      .first<{ id: string }>()

    if (next) {
      await db.prepare(`UPDATE bank_accounts SET is_default = 1 WHERE id = ?`).bind(next.id).run()
    }
  }

  return 'deleted'
}
