import type { H3Event } from 'h3'
import { telegramTestRequestSchema } from '#shared/schemas/telegram'
import { sendTestDeclarationReminder } from '../services/declaration-reminders'
import { apiError } from './api'
import { requireDb } from './bindings'
import { readJsonBody } from './validation'

export async function testTelegramReminder(event: H3Event) {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const input = telegramTestRequestSchema.safeParse(await readJsonBody(event))
  if (!input.success) {
    throw apiError(400, 'VALIDATION_ERROR', 'The Telegram test request is invalid.', input.error)
  }

  const { day, useLedgerData } = input.data
  await sendTestDeclarationReminder(
    useRuntimeConfig(event).ledgeruliOrigin,
    day,
    requireDb(event),
    useLedgerData,
  )
  return { sent: true }
}
