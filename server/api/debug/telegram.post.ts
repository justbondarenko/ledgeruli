import { z } from 'zod/v4'
import { sendTestDeclarationReminder } from '../../services/declaration-reminders'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { requireDebugAccess } from '../../utils/debug-access'

const testRequest = z.strictObject({
  day: z.literal([5, 10, 14]),
  useLedgerData: z.boolean(),
})

export default defineEventHandler(async (event) => {
  await requireDebugAccess(event)
  if (getHeader(event, 'content-type')?.split(';')[0] !== 'application/json') {
    throw apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send a JSON request.')
  }

  const input = testRequest.safeParse(await readBody(event))
  if (!input.success)
    throw apiError(400, 'VALIDATION_ERROR', 'The Telegram test request is invalid.', input.error)

  const { day, useLedgerData } = input.data
  await sendTestDeclarationReminder(
    useRuntimeConfig(event),
    day,
    useLedgerData ? requireDb(event) : undefined,
  )
  return { sent: true }
})
