import { MIN_PERIOD, nextMonth } from './dates'

/**
 * Income declarations are filed between the 5th and the 15th of the month
 * following the period they cover: September is declared 5–15 October.
 *
 * The Revenue Service works in Tbilisi time and does not move the deadline off
 * a weekend, so every date here is a strict calendar date in Asia/Tbilisi,
 * whatever the device clock says.
 */
export const WINDOW_OPENS_DAY = 5
export const DEADLINE_DAY = 15

export type DeclarationSeverity = 'muted' | 'warning' | 'danger' | 'overdue' | 'filed'

export interface DeclarationStatus {
  /** Period being declared, YYYY-MM. */
  period: string
  /** Strict deadline, YYYY-MM-DD. */
  deadline: string
  /** Whole days from today to the deadline. Negative once it has passed. */
  daysLeft: number
  /** Days until the window opens; 0 once it is open. */
  daysUntilOpen: number
  windowOpen: boolean
  filed: boolean
  severity: DeclarationSeverity
}

const tbilisiParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tbilisi',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today's calendar date in Tbilisi, as YYYY-MM-DD. */
export function tbilisiToday(now: Date = new Date()): string {
  return tbilisiParts.format(now)
}

/** Whole days between two YYYY-MM-DD calendar dates, ignoring any clock time. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** The period a YYYY-MM month declares: the month before it. */
export function previousPeriod(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  return monthNumber === 1
    ? `${year! - 1}-12`
    : `${year}-${String(monthNumber! - 1).padStart(2, '0')}`
}

/** The next scheduled deadline on or after today for a return not already marked filed. */
export function nextDeclaration(today: string, filedPeriods: readonly string[] = []) {
  const month = today.slice(0, 7)
  let period = Number(today.slice(8)) <= DEADLINE_DAY ? previousPeriod(month) : month
  if (period < MIN_PERIOD) period = MIN_PERIOD
  while (filedPeriods.includes(period)) period = nextMonth(period)
  return declarationWindow(period)
}

export function declarationWindow(period: string) {
  const filingMonth = nextMonth(period)
  return {
    period,
    opens: `${filingMonth}-${String(WINDOW_OPENS_DAY).padStart(2, '0')}`,
    deadline: `${filingMonth}-${DEADLINE_DAY}`,
  }
}

export function deadlineCountdown(today: string, deadline: string) {
  const days = daysBetween(today, deadline)
  if (days < 0) return `${-days} ${days === -1 ? 'day' : 'days'} overdue`
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `Due in ${days} days`
}

/**
 * Which period is on the clock today, and how loudly to say so.
 *
 * Before the 5th the previous period is not yet filable, so the status points
 * at it with `windowOpen: false` and counts down to the opening instead.
 */
export function declarationStatus(
  now: Date = new Date(),
  filedPeriods: readonly string[] = [],
): DeclarationStatus | null {
  const today = tbilisiToday(now)
  const currentMonth = today.slice(0, 7)
  const day = Number(today.slice(8, 10))

  // Before the window opens, the month just gone is still the one in view;
  // after the deadline passes unfiled it stays in view as overdue.
  const period = previousPeriod(currentMonth)

  // Nothing to declare before the ledger's first period has closed.
  if (period < MIN_PERIOD) return null

  const deadline = `${currentMonth}-${String(DEADLINE_DAY).padStart(2, '0')}`
  const daysLeft = daysBetween(today, deadline)
  const daysUntilOpen = Math.max(0, WINDOW_OPENS_DAY - day)
  const windowOpen = day >= WINDOW_OPENS_DAY && daysLeft >= 0
  const filed = filedPeriods.includes(period)

  return {
    period,
    deadline,
    daysLeft,
    daysUntilOpen,
    windowOpen,
    filed,
    severity: severityFor({ filed, windowOpen, daysLeft }),
  }
}

function severityFor({
  filed,
  windowOpen,
  daysLeft,
}: Pick<DeclarationStatus, 'filed' | 'windowOpen' | 'daysLeft'>): DeclarationSeverity {
  if (filed) return 'filed'
  if (daysLeft < 0) return 'overdue'
  if (!windowOpen) return 'muted'
  // The 5th through the 10th is the ordinary filing window. From the 11th,
  // there are fewer than five days left and the reminder becomes urgent.
  return daysLeft < 5 ? 'danger' : 'warning'
}
