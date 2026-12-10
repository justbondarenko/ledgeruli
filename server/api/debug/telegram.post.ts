import { requireDebugAccess } from '../../utils/debug-access'
import { testTelegramReminder } from '../../utils/test-telegram-reminder'

export default defineEventHandler(async (event) => {
  await requireDebugAccess(event)
  return await testTelegramReminder(event)
})
