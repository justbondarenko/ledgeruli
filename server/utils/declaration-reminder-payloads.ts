import type { ReminderDay } from '#shared/schemas/telegram'
import { WINDOW_OPENS_DAY } from '#shared/utils/declaration'

const reminders = {
  [WINDOW_OPENS_DAY]: { icon: '📂', title: 'filing open' },
  10: { icon: '🔔', title: 'declaration still unfiled' },
  14: { icon: '⚠️', title: 'declaration due tomorrow' },
} as const

export interface ReminderDetails {
  period: string
  deadline: string
  day: ReminderDay
}

const monthFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const deadlineFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})
const gelFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'GEL',
  currencyDisplay: 'code',
})

export function buildDeclarationReminderPayloads(
  { period, deadline, day }: ReminderDetails,
  report: { totalGel: string; taxDueGel: string },
  chatId: string,
  test: 'dummy' | 'ledger' | undefined,
  origin?: string,
) {
  const month = monthFormat.format(new Date(`${period}-01T00:00:00Z`))
  const due = `${deadlineFormat.format(new Date(`${deadline}T00:00:00Z`))} at 23:59 Tbilisi time`
  const turnover = gelFormat.format(report.totalGel as `${number}`)
  const tax = gelFormat.format(report.taxDueGel as `${number}`)
  const urgent = day === 14
  const { icon, title } = reminders[day]
  const headline = `${icon} ${month} ${title}`
  const turnoverLabel = '💰 Turnover;'
  const taxLabel = '🧾 Tax due (1%);'
  const deadlineLine = `📅 Deadline: ${due}`
  const testNote = test ? `\nTest reminder (${test === 'dummy' ? 'dummy' : 'ledger data'})` : ''
  const declarationUrl = origin ? URL.parse('/declaration-assistant', origin) : null
  const link = declarationUrl?.protocol === 'https:' && declarationUrl.origin === origin
  declarationUrl?.searchParams.set('month', period)
  const common = {
    chat_id: chatId,
    protect_content: true,
    reply_markup: link
      ? { inline_keyboard: [[{ text: 'Open in Ledgeruli', url: declarationUrl.href }]] }
      : undefined,
  }

  return {
    widget: {
      ...common,
      caption: `${deadlineLine}${testNote}`,
      html: `<style>
  .summary { padding: 12px; border-radius: 10px; background: var(--tg-theme-secondary-bg-color); overflow-wrap: anywhere; }
  .urgent { border-top: 3px solid var(--tg-theme-destructive-text-color); }
  .urgent h2 { color: var(--tg-theme-destructive-text-color); }
  h2 { margin: 0 0 4px; font-size: 1.15rem; }
  dl { margin: 10px 0 0; }
  dd { margin: 0 0 6px; font-weight: 700; }
</style>
<section class="summary${urgent ? ' urgent' : ''}">
  <h2>${headline}</h2>
  <dl>
    <dt>${turnoverLabel}</dt><dd>${turnover}</dd>
    <dt>${taxLabel}</dt><dd>${tax}</dd>
  </dl>
</section>`,
    },
    text: {
      ...common,
      parse_mode: 'HTML',
      text: `<b>${headline}</b>\n\n${turnoverLabel} <b>${turnover}</b>\n${taxLabel} <b>${tax}</b>\n\n${urgent ? `<b>${deadlineLine}</b>` : deadlineLine}${testNote}`,
    },
  }
}
