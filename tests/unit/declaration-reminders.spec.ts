// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { markFiled } from '../../server/db/filings'
import { getTelegramConnection, saveTelegramConnection } from '../../server/db/telegram-settings'
import {
  sendDeclarationReminder,
  sendTestDeclarationReminder,
} from '../../server/services/declaration-reminders'
import { createTestDb } from '../helpers/d1'

async function setup({ connected = true } = {}) {
  const db = createTestDb([
    'migrations/0001_create_records.sql',
    'migrations/0002_create_filings.sql',
    'migrations/0007_create_declaration_reminder_log.sql',
    'migrations/0008_create_telegram_settings.sql',
  ])
  if (connected) await saveTelegramConnection(db, { botToken: '98765:test-token', chatId: '12345' })
  return db
}

const ledgeruliOrigin = 'https://ledger.example.com'
const fetchTelegram = vi.fn<typeof fetch>()
const opening = new Date('2027-01-05T08:00:00Z')
const followUp = new Date('2027-01-10T08:00:00Z')
const urgent = new Date('2027-01-14T08:00:00Z')

function sentWidget(callIndex = 0) {
  const [url, options] = fetchTelegram.mock.calls[callIndex]!
  expect(url).toBe('https://api.telegram.org/bot98765:test-token/sendWidget')
  expect(options?.method).toBe('POST')
  expect(options?.redirect).toBe('manual')
  return JSON.parse(options?.body as string)
}

beforeEach(() => {
  fetchTelegram.mockReset()
  fetchTelegram.mockImplementation(async () => Response.json({ ok: true }))
  vi.stubGlobal('fetch', fetchTelegram)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Telegram declaration reminders', () => {
  it('sends each reminder with the previous month’s turnover and tax', async () => {
    const db = await setup()
    await db
      .prepare(
        `INSERT INTO records (id, date, amount, currency, rate, rate_valid_from, gel_amount, created_at, updated_at)
       VALUES ('previous', '2026-12-31', '50.01', 'USD', '2.75', '2026-12-31', '137.5275', '', ''),
              ('current', '2027-01-01', '900', 'USD', '2.75', '2027-01-01', '2475', '', '')`,
      )
      .run()

    await markFiled(db, '2026-11')
    await sendDeclarationReminder(ledgeruliOrigin, db, opening)
    await sendDeclarationReminder(ledgeruliOrigin, db, followUp)
    await sendDeclarationReminder(ledgeruliOrigin, db, urgent)

    expect(fetchTelegram).toHaveBeenCalledTimes(3)
    expect(sentWidget()).toMatchObject({
      chat_id: '12345',
      protect_content: true,
      caption: expect.stringContaining('Deadline: January 15 at 23:59 Tbilisi time'),
      html: expect.stringContaining('<dt>💰 Turnover;</dt><dd>GEL 137.53</dd>'),
    })
    expect(sentWidget().html).toContain('<dt>🧾 Tax due (1%);</dt><dd>GEL 1.38</dd>')
    expect(sentWidget(1).html).toContain('🔔 December 2026 declaration still unfiled')
    expect(sentWidget(2).html).toContain('class="summary urgent"')
    expect(sentWidget(2).html).toContain('declaration due tomorrow')
    expect(sentWidget(2).caption).toContain('January 15 at 23:59 Tbilisi time')
  })

  it('skips filed periods, non-reminder days, and unconfigured deployments', async () => {
    const db = await setup()
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    await markFiled(db, '2026-12')

    await sendDeclarationReminder(ledgeruliOrigin, db, opening)
    await sendDeclarationReminder(ledgeruliOrigin, db, followUp)
    await sendDeclarationReminder(ledgeruliOrigin, db, urgent)
    await sendDeclarationReminder(ledgeruliOrigin, db, new Date('2027-01-15T05:00:00Z'))
    const unconfiguredDb = await setup({ connected: false })
    await sendDeclarationReminder(ledgeruliOrigin, unconfiguredDb, opening)
    expect(fetchTelegram).not.toHaveBeenCalled()
    expect(info.mock.calls.map(([message]) => message)).toEqual(
      Array(4).fill('[TELEGRAM] Reminder skipped'),
    )
  })

  it('reports Telegram rejections and uncertain delivery', async () => {
    const db = await setup()
    const failures = vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchTelegram
      .mockResolvedValueOnce(Response.json({ ok: false }, { status: 400 }))
      .mockResolvedValueOnce(Response.json({ ok: false }, { status: 429 }))
    await expect(sendDeclarationReminder(ledgeruliOrigin, db, opening)).rejects.toThrow('HTTP 429')

    fetchTelegram
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
      .mockRejectedValueOnce(new Error('failed with test-token'))
    await expect(sendDeclarationReminder(ledgeruliOrigin, db, followUp)).rejects.toThrow(
      'Telegram delivery is unconfirmed for the 2026-12 day 10 reminder.',
    )
    expect(fetchTelegram).toHaveBeenCalledTimes(4)
    expect(failures).toHaveBeenCalledWith('[TELEGRAM] Reminder delivery failed', {
      period: '2026-12',
      day: 10,
      test: false,
      method: 'sendMessage',
      status: undefined,
      stage: 'request',
      rejected: false,
      timedOut: false,
    })
  })

  it('retries at the next hour and stops after the text fallback is confirmed', async () => {
    const db = await setup()
    const notAvailable = () => Response.json({ ok: false }, { status: 503 })
    fetchTelegram
      .mockResolvedValueOnce(notAvailable())
      .mockResolvedValueOnce(notAvailable())
      .mockResolvedValueOnce(notAvailable())

    await expect(sendDeclarationReminder(ledgeruliOrigin, db, opening)).rejects.toThrow(
      'Telegram delivery is unconfirmed',
    )
    await sendDeclarationReminder(ledgeruliOrigin, db, new Date('2027-01-05T08:30:00Z'))
    expect(fetchTelegram).toHaveBeenCalledTimes(2)

    await sendDeclarationReminder(ledgeruliOrigin, db, new Date('2027-01-05T09:00:00Z'))
    expect(fetchTelegram.mock.calls[3]?.[0]).toBe(
      'https://api.telegram.org/bot98765:test-token/sendMessage',
    )
    await sendDeclarationReminder(ledgeruliOrigin, db, new Date('2027-01-05T10:00:00Z'))
    expect(fetchTelegram).toHaveBeenCalledTimes(4)
  })

  it('lets one simultaneous scheduled invocation send and keeps test sends independent', async () => {
    const db = await setup()
    await sendTestDeclarationReminder(ledgeruliOrigin, 5, db, true, opening)

    await Promise.all([
      sendDeclarationReminder(ledgeruliOrigin, db, opening),
      sendDeclarationReminder(ledgeruliOrigin, db, opening),
    ])
    expect(fetchTelegram).toHaveBeenCalledTimes(2)

    await sendTestDeclarationReminder(ledgeruliOrigin, 5, db, true, opening)
    await sendDeclarationReminder(ledgeruliOrigin, db, new Date('2027-01-05T09:00:00Z'))
    expect(fetchTelegram).toHaveBeenCalledTimes(3)
  })

  it.each([undefined, 'http://ledger.example.com', 'invalid'])(
    'sends without a link when the origin is %s',
    async (origin) => {
      await sendTestDeclarationReminder(origin, 5, await setup(), false, opening)
      expect(sentWidget()).not.toHaveProperty('reply_markup')
    },
  )

  it('sends any test variant immediately even for a filed period', async () => {
    const db = await setup()
    const now = new Date('2027-01-20T05:00:00Z')
    await markFiled(db, '2026-12')

    await sendTestDeclarationReminder(ledgeruliOrigin, 5, db, true, now)
    await sendTestDeclarationReminder(ledgeruliOrigin, 10, db, false, now)
    await sendTestDeclarationReminder(ledgeruliOrigin, 14, db, true, now)
    await sendTestDeclarationReminder(ledgeruliOrigin, 14, db, true, now)
    await sendDeclarationReminder(ledgeruliOrigin, db, opening)

    expect(fetchTelegram).toHaveBeenCalledTimes(4)
    expect(sentWidget().html).toContain('📂 December 2026 filing open')
    expect(sentWidget().html).toContain('<dt>💰 Turnover;</dt><dd>GEL 0.00</dd>')
    expect(sentWidget(1).caption).toMatch(/\(dummy\)$/)
    expect(sentWidget(1).html).toContain('<dt>🧾 Tax due (1%);</dt><dd>GEL 125.00</dd>')
    expect(sentWidget(2).html).toContain('declaration due tomorrow')
    expect(sentWidget(3).caption).toContain('Test reminder (ledger data)')
  })

  it('uses the replacement token for both send paths and stops sending after disconnect', async () => {
    const db = await setup()
    const connection = { botToken: '56789:saved-bot-token', chatId: '1234567890123456' }
    await saveTelegramConnection(db, connection)
    const replacement = { ...connection, botToken: '56789:replacement-token' }
    await saveTelegramConnection(db, replacement)
    expect(await getTelegramConnection(db)).toEqual(replacement)

    await sendTestDeclarationReminder(ledgeruliOrigin, 5, db, false, opening)
    await sendDeclarationReminder(ledgeruliOrigin, db, opening)
    expect(fetchTelegram).toHaveBeenCalledTimes(2)
    for (const [url, options] of fetchTelegram.mock.calls) {
      expect(url).toBe('https://api.telegram.org/bot56789:replacement-token/sendWidget')
      expect(JSON.parse(options?.body as string)).toMatchObject({ chat_id: connection.chatId })
    }

    await saveTelegramConnection(db, null)
    await sendDeclarationReminder(ledgeruliOrigin, db, followUp)
    await expect(
      sendTestDeclarationReminder(ledgeruliOrigin, 10, db, false, followUp),
    ).rejects.toThrow('Save your Telegram connection first.')
    expect(fetchTelegram).toHaveBeenCalledTimes(2)
    expect(await getTelegramConnection(db)).toBeNull()
  })

  it.each([
    ['rejection', () => Response.json({ ok: false }, { status: 400 })],
    ['non-JSON response', () => new Response('Unavailable', { status: 503 })],
    [
      'fetch error',
      () => {
        throw new Error('failed with test-token')
      },
    ],
  ])('sends an urgent formatted message once after a widget %s', async (_failure, widget) => {
    const db = await setup()
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {})
    fetchTelegram.mockImplementationOnce(async () => widget())

    await sendDeclarationReminder(ledgeruliOrigin, db, urgent)

    expect(info.mock.calls.map(([message]) => message)).toEqual([
      '[TELEGRAM] Reminder starting',
      '[TELEGRAM] Reminder building payload',
      '[TELEGRAM] Reminder sending',
      '[TELEGRAM] Reminder sending',
      '[TELEGRAM] Reminder delivered',
      '[TELEGRAM] Reminder recorded as sent',
    ])
    expect(warnings).toHaveBeenCalledWith(
      '[TELEGRAM] Reminder delivery failed',
      expect.objectContaining({ period: '2026-12', day: 14, method: 'sendWidget' }),
    )
    expect(JSON.stringify(warnings.mock.calls)).not.toMatch(/test-token|12345/)

    expect(fetchTelegram).toHaveBeenCalledTimes(2)
    const [url, request] = fetchTelegram.mock.calls[1]!
    expect(url).toBe('https://api.telegram.org/bot98765:test-token/sendMessage')
    const body = JSON.parse(request?.body as string)
    expect(body.parse_mode).toBe('HTML')
    expect(body.text).toMatch(/^<b>⚠️ December 2026 declaration due tomorrow<\/b>/)
    expect(body.text).toContain('💰 Turnover; <b>GEL 0.00</b>')
    expect(body.text).toContain('🧾 Tax due (1%); <b>GEL 0.00</b>')
    expect(body.reply_markup.inline_keyboard).toEqual([
      [
        {
          text: 'Open in Ledgeruli',
          url: 'https://ledger.example.com/declaration-assistant?month=2026-12',
        },
      ],
    ])
  })
})
