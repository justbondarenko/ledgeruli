import type { D1Database } from '../utils/bindings'

export async function claimDeclarationReminder(db: D1Database, date: string, hour: string) {
  // The conditional write gives only one invocation the right to send in each hour.
  const result = await db
    .prepare(
      `INSERT INTO declaration_reminder_log (reminder_date, last_attempt_hour)
       VALUES (?, ?)
       ON CONFLICT (reminder_date) DO UPDATE SET last_attempt_hour = excluded.last_attempt_hour
       WHERE declaration_reminder_log.sent_at IS NULL
         AND declaration_reminder_log.last_attempt_hour < excluded.last_attempt_hour`,
    )
    .bind(date, hour)
    .run()
  return (result.meta.changes ?? 0) > 0
}

export async function markDeclarationReminderSent(db: D1Database, date: string) {
  await db
    .prepare(
      `UPDATE declaration_reminder_log SET sent_at = ?
       WHERE reminder_date = ? AND sent_at IS NULL`,
    )
    .bind(new Date().toISOString(), date)
    .run()
}
