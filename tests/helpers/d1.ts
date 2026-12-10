import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type { D1Database, D1PreparedStatement } from '../../server/utils/bindings'

/**
 * D1's interface over node:sqlite, so the DB modules can be tested against real
 * SQL — the migration file itself, constraints and all — without a dependency or
 * a wrangler process. Enough of D1 for `server/db/*`, not a general shim.
 */
export function createTestDb(migrationPaths: string[]): D1Database {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON')
  for (const path of migrationPaths) sqlite.exec(readFileSync(path, 'utf8'))

  function statement(query: string, params: unknown[] = []): D1PreparedStatement {
    const prepared = sqlite.prepare(query)
    const bound = params as never[]

    return {
      bind: (...values: unknown[]) => statement(query, values),
      first: async <T>() => (prepared.get(...bound) ?? null) as T | null,
      all: async <T>() => ({ results: prepared.all(...bound) as T[], success: true, meta: {} }),
      run: async () => {
        const result = prepared.run(...bound)
        return { success: true, meta: { changes: Number(result.changes) } }
      },
    }
  }

  return {
    prepare: (query: string) => statement(query),
    batch: async (statements: D1PreparedStatement[]) => {
      sqlite.exec('BEGIN')
      try {
        const results = []
        for (const item of statements) results.push(await item.run())
        sqlite.exec('COMMIT')
        return results
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    },
  }
}
