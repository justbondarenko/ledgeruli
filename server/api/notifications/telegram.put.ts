import { telegramConnectionSchema, type TelegramConnectionStatus } from '#shared/schemas/telegram'
import { saveTelegramConnection } from '../../db'
import { apiError } from '../../utils/api'
import { requireDb } from '../../utils/bindings'
import { readJsonBody } from '../../utils/validation'

export default defineEventHandler(async (event): Promise<TelegramConnectionStatus> => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const input = telegramConnectionSchema.safeParse(await readJsonBody(event))
  if (!input.success) {
    throw apiError(400, 'VALIDATION_ERROR', 'The Telegram connection is invalid.')
  }

  await saveTelegramConnection(requireDb(event), input.data)
  return { hasBotToken: true, chatId: input.data.chatId }
})
