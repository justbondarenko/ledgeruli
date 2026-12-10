import { z } from 'zod/v4'
import { WINDOW_OPENS_DAY } from '../utils/declaration'

export const REMINDER_DAYS = [WINDOW_OPENS_DAY, 10, 14] as const
export type ReminderDay = (typeof REMINDER_DAYS)[number]

export const telegramConnectionSchema = z.strictObject({
  botToken: z
    .string()
    .trim()
    .max(128)
    .regex(/^\d+:[\w-]+$/, 'Enter the bot token from BotFather.'),
  chatId: z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,15}$/, 'Enter the numeric ID of your private Telegram chat.'),
})

export type TelegramConnection = z.infer<typeof telegramConnectionSchema>

export type TelegramConnectionStatus =
  { hasBotToken: true; chatId: string } | { hasBotToken: false; chatId: null }

export const telegramTestRequestSchema = z.strictObject({
  day: z.literal(REMINDER_DAYS),
  useLedgerData: z.boolean(),
})
