export const formatDate = (date: string) => {
  if (!date) return ''
  const normalized = date.length === 10 ? `${date}T00:00:00` : date
  return new Date(normalized).toLocaleString('en-US', { dateStyle: 'long' })
}

/**
 * Today where the person is, not in UTC. After 8pm in Tbilisi those are
 * different days, and a payment dated yesterday is converted at yesterday's
 * rate.
 */
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** An invoice is due ten calendar days after it is issued unless told otherwise. */
export const DEFAULT_PAYMENT_DAYS = 10

export function dueDateDefault(issueDate: string, days = DEFAULT_PAYMENT_DAYS) {
  const [year, month, day] = issueDate.split('-').map(Number)
  const due = new Date(Date.UTC(year!, month! - 1, day! + days))
  return due.toISOString().slice(0, 10)
}

export const MIN_YEAR = 2026
export const MIN_MONTH = 9
export const MIN_PERIOD = '2026-09'

export function addMonths(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const totalMonths = year! * 12 + (monthNumber! - 1) + offset
  const targetYear = Math.floor(totalMonths / 12)
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}`
}

export function nextMonth(month: string): string {
  return addMonths(month, 1)
}

/** Consecutive YYYY-MM strings ending at `endMonth`, ordered oldest to newest. */
export function rollingMonths(endMonth: string, count = 12): string[] {
  return Array.from({ length: count }, (_, index) => addMonths(endMonth, index - (count - 1)))
}

const monthFormat = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const shortDateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

export function formatPeriod(period: string) {
  return monthFormat.format(new Date(`${period}-01T00:00:00Z`))
}

export function formatCalendarDate(date: string) {
  return shortDateFormat.format(new Date(`${date}T00:00:00Z`))
}

export const ALL_MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
] as const
