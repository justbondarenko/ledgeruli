import type { D1Database } from '../utils/bindings'

export interface Filing {
  period: string
  filedAt: string
}

export async function listFilings(db: D1Database): Promise<Filing[]> {
  const result = await db
    .prepare(`SELECT period, filed_at FROM filings ORDER BY period DESC`)
    .all<{ period: string; filed_at: string }>()

  return (result.results ?? []).map((row) => ({ period: row.period, filedAt: row.filed_at }))
}

export async function markFiled(db: D1Database, period: string): Promise<Filing> {
  const filedAt = new Date().toISOString()

  // Re-marking an already filed period keeps the original date: the first
  // submission is the one that met the deadline.
  await db
    .prepare(`INSERT INTO filings (period, filed_at) VALUES (?, ?) ON CONFLICT (period) DO NOTHING`)
    .bind(period, filedAt)
    .run()

  const row = await db
    .prepare(`SELECT period, filed_at FROM filings WHERE period = ?`)
    .bind(period)
    .first<{ period: string; filed_at: string }>()

  return { period, filedAt: row?.filed_at ?? filedAt }
}

export async function unmarkFiled(db: D1Database, period: string): Promise<void> {
  await db.prepare(`DELETE FROM filings WHERE period = ?`).bind(period).run()
}
