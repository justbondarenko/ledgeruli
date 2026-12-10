import type { TelegramConnectionStatus } from '#shared/schemas/telegram'
import { getTelegramConnection } from '../../db'
import { requireDb } from '../../utils/bindings'

export default defineEventHandler(async (event): Promise<TelegramConnectionStatus> => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const connection = await getTelegramConnection(requireDb(event))
  return connection
    ? { hasBotToken: true, chatId: connection.chatId }
    : { hasBotToken: false, chatId: null }
})
