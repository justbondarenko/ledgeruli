import {
  DEADLINE_DAY,
  declarationStatus,
  previousPeriod,
  tbilisiToday,
  WINDOW_OPENS_DAY,
} from '#shared/utils/declaration'
import { multiplyDecimals } from '#shared/utils/decimal'
import {
  claimDeclarationReminder,
  getMonthlyReport,
  listFilings,
  markDeclarationReminderSent,
} from '../db'
import { apiError } from '../utils/api'
import type { D1Database } from '../utils/bindings'
import {
  buildDeclarationReminderPayloads,
  type ReminderDay,
  type ReminderDetails,
} from '../utils/declaration-reminder-payloads'

interface TelegramConfig {
  telegramBotToken: string
  telegramChatId: string | number
  ledgeruliOrigin?: string
}

interface TelegramDelivery {
  token: string
  context: { period: string; day: ReminderDay; test: boolean }
}

type ReminderPayloads = ReturnType<typeof buildDeclarationReminderPayloads>

export async function sendDeclarationReminder(
  config: TelegramConfig,
  db: D1Database | undefined,
  scheduledAt: Date,
) {
  const status = declarationStatus(scheduledAt)
  if (!status?.windowOpen) return

  const day = DEADLINE_DAY - status.daysLeft
  if (day !== WINDOW_OPENS_DAY && day !== 10 && day !== 14) return

  if (!config.telegramBotToken && !config.telegramChatId) {
    console.info('[TELEGRAM] Reminder skipped', {
      period: status.period,
      day,
      reason: 'not configured',
    })
    return
  }
  if (!db) throw new Error('Telegram declaration reminders require the D1 binding.')
  if ((await listFilings(db)).some((filing) => filing.period === status.period)) {
    console.info('[TELEGRAM] Reminder skipped', {
      period: status.period,
      day,
      reason: 'already filed',
    })
    return
  }

  const reminderDate = tbilisiToday(scheduledAt)
  const attemptHour = `${scheduledAt.toISOString().slice(0, 13)}:00:00.000Z`
  if (!(await claimDeclarationReminder(db, reminderDate, attemptHour))) {
    console.info('[TELEGRAM] Reminder skipped', {
      period: status.period,
      day,
      attemptHour,
      reason: 'already sent or attempt already claimed',
    })
    return
  }

  await deliverDeclarationReminder(
    config,
    { period: status.period, deadline: status.deadline, day },
    db,
  )
  await markDeclarationReminderSent(db, reminderDate)
  console.info('[TELEGRAM] Reminder recorded as sent', { period: status.period, day, attemptHour })
}

export async function sendTestDeclarationReminder(
  config: TelegramConfig,
  day: ReminderDay,
  db?: D1Database,
  now = new Date(),
) {
  const month = tbilisiToday(now).slice(0, 7)
  const period = previousPeriod(month)
  const deadline = `${month}-${DEADLINE_DAY}`
  await deliverDeclarationReminder(config, { period, deadline, day }, db, true)
}

async function deliverDeclarationReminder(
  config: TelegramConfig,
  reminder: ReminderDetails,
  db?: D1Database,
  test = false,
) {
  const { period, day } = reminder
  const context: TelegramDelivery['context'] = { period, day, test }
  console.info('[TELEGRAM] Reminder starting', context)
  const token = config.telegramBotToken
  const chatId = String(config.telegramChatId)
  if (typeof token !== 'string' || !token || !/^[1-9]\d*$/.test(chatId)) {
    throw apiError(
      503,
      'TELEGRAM_NOT_CONFIGURED',
      'Set NUXT_TELEGRAM_BOT_TOKEN and NUXT_TELEGRAM_CHAT_ID to a bot token and numeric private chat ID.',
    )
  }

  console.info('[TELEGRAM] Reminder building payload', {
    ...context,
    source: db ? 'ledger' : 'dummy',
  })
  const dummyTurnover = '12500'
  const report = db
    ? await getMonthlyReport(db, period)
    : { totalGel: dummyTurnover, taxDueGel: multiplyDecimals(dummyTurnover, '0.01') }
  const { widget, text } = buildDeclarationReminderPayloads(
    reminder,
    report,
    chatId,
    test && !db,
    config.ledgeruliOrigin,
  )
  const delivery = { token, context }

  try {
    await sendWidget(delivery, widget)
  } catch {
    await sendText(delivery, text)
  }
}

async function sendWidget(
  { token, context }: TelegramDelivery,
  payload: ReminderPayloads['widget'],
) {
  const attempt = { ...context, method: 'sendWidget' }
  console.info('[TELEGRAM] Reminder sending', attempt)
  let status: number | undefined
  let stage = 'request'
  let rejected = false
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendWidget`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      redirect: 'manual',
      body: JSON.stringify(payload),
    })
    status = response.status
    stage = 'parse response'
    const result = (await response.json()) as { ok?: boolean } | null
    stage = 'validate response'
    if (!response.ok || result?.ok !== true) {
      rejected = status < 500 && result?.ok === false
      throw new Error('Telegram did not confirm delivery')
    }
    console.info('[TELEGRAM] Reminder delivered', { ...attempt, status })
  } catch (error) {
    console.warn('[TELEGRAM] Reminder delivery failed', {
      ...attempt,
      status,
      stage,
      rejected,
      timedOut: error instanceof DOMException && error.name === 'TimeoutError',
    })
    throw telegramDeliveryError(context, status, rejected)
  }
}

async function sendText({ token, context }: TelegramDelivery, payload: ReminderPayloads['text']) {
  const attempt = { ...context, method: 'sendMessage' }
  console.info('[TELEGRAM] Reminder sending', attempt)
  let status: number | undefined
  let stage = 'request'
  let rejected = false
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      redirect: 'manual',
      body: JSON.stringify(payload),
    })
    status = response.status
    stage = 'parse response'
    const result = (await response.json()) as { ok?: boolean } | null
    stage = 'validate response'
    if (!response.ok || result?.ok !== true) {
      rejected = status < 500 && result?.ok === false
      throw new Error('Telegram did not confirm delivery')
    }
    console.info('[TELEGRAM] Reminder delivered', { ...attempt, status })
  } catch (error) {
    console.error('[TELEGRAM] Reminder delivery failed', {
      ...attempt,
      status,
      stage,
      rejected,
      timedOut: error instanceof DOMException && error.name === 'TimeoutError',
    })
    throw telegramDeliveryError(context, status, rejected)
  }
}

function telegramDeliveryError(
  { period, day }: TelegramDelivery['context'],
  status: number | undefined,
  rejected: boolean,
) {
  return apiError(
    502,
    rejected ? 'TELEGRAM_REJECTED' : 'TELEGRAM_UNCONFIRMED',
    rejected
      ? `Telegram rejected the ${period} day ${day} reminder (HTTP ${status}).`
      : `Telegram delivery is unconfirmed for the ${period} day ${day} reminder.`,
  )
}
