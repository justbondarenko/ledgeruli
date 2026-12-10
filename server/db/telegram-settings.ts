import type { TelegramConnection } from '#shared/schemas/telegram'
import type { D1Database } from '../utils/bindings'

export async function getTelegramConnection(db: D1Database) {
  return await db
    .prepare(
      `SELECT bot_token AS botToken, chat_id AS chatId FROM telegram_settings
       WHERE id = 1 AND bot_token IS NOT NULL`,
    )
    .first<TelegramConnection>()
}

export async function saveTelegramConnection(
  db: D1Database,
  connection: TelegramConnection | null,
) {
  await db
    .prepare(
      `INSERT INTO telegram_settings (id, bot_token, chat_id) VALUES (1, ?, ?)
       ON CONFLICT (id) DO UPDATE SET bot_token = excluded.bot_token, chat_id = excluded.chat_id`,
    )
    .bind(connection?.botToken ?? null, connection?.chatId ?? null)
    .run()
}
