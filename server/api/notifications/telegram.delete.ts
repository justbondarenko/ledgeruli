import type { TelegramConnectionStatus } from '#shared/schemas/telegram'
import { saveTelegramConnection } from '../../db'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event): Promise<TelegramConnectionStatus> => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await saveTelegramConnection(requireDb(event), null)
  return { hasBotToken: false, chatId: null }
})
