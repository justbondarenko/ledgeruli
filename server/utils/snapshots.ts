import type { InvoiceSnapshots } from '../db'
import {
  bankSnapshotSchema,
  clientSnapshotSchema,
  issuerSnapshotSchema,
} from '#shared/schemas/invoice'
import { getBankAccount, getClient, getProfile } from '../db'
import { apiError } from './api'
import type { D1Database } from './bindings'

/**
 * An invoice carries copies of the issuer, the bank account and the client, not
 * references to them, so everything it prints is resolved here — once when the
 * draft is created and again on every draft save.
 */
export async function resolveSnapshots(
  db: D1Database,
  clientId: string,
  bankAccountId: string,
): Promise<InvoiceSnapshots> {
  const profile = await getProfile(db)
  if (!profile) {
    throw apiError(
      412,
      'PROFILE_INCOMPLETE',
      'Fill in your business details on the profile page before invoicing.',
    )
  }

  const bank = await getBankAccount(db, bankAccountId)
  if (!bank) throw apiError(422, 'BANK_ACCOUNT_NOT_FOUND', 'That bank account no longer exists.')

  const client = await getClient(db, clientId)
  if (!client) throw apiError(422, 'CLIENT_NOT_FOUND', 'That client no longer exists.')

  return {
    issuer: issuerSnapshotSchema.parse(profile),
    bank: bankSnapshotSchema.parse(bank),
    client: clientSnapshotSchema.parse(client),
  }
}
