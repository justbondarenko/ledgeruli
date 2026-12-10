import { describe, expect, it } from 'vitest'
import {
  daysBetween,
  declarationStatus,
  nextDeclaration,
  previousPeriod,
  tbilisiToday,
} from '#shared/utils/declaration'

/** A fixed instant at midday Tbilisi, so the device timezone cannot sway it. */
function at(date: string) {
  return new Date(`${date}T08:00:00Z`)
}

describe('tbilisiToday', () => {
  it('uses the Tbilisi calendar date, not UTC', () => {
    // 21:00 UTC on the 14th is already the 15th in Tbilisi (UTC+4).
    expect(tbilisiToday(new Date('2026-10-14T21:00:00Z'))).toBe('2026-10-15')
    expect(tbilisiToday(new Date('2026-10-14T19:00:00Z'))).toBe('2026-10-14')
  })
})

describe('previousPeriod', () => {
  it('steps back one month across a year boundary', () => {
    expect(previousPeriod('2026-10')).toBe('2026-09')
    expect(previousPeriod('2027-01')).toBe('2026-12')
  })
})

describe('daysBetween', () => {
  it('counts whole calendar days', () => {
    expect(daysBetween('2026-10-10', '2026-10-15')).toBe(5)
    expect(daysBetween('2026-10-16', '2026-10-15')).toBe(-1)
  })
})

describe('nextDeclaration', () => {
  it('includes the deadline itself, then shows the next scheduled return', () => {
    expect(nextDeclaration('2026-11-15')).toEqual({
      period: '2026-10',
      opens: '2026-11-05',
      deadline: '2026-11-15',
    })
    expect(nextDeclaration('2026-11-16')).toEqual({
      period: '2026-11',
      opens: '2026-12-05',
      deadline: '2026-12-15',
    })
  })

  it('skips marked periods across New Year and starts at the first supported month', () => {
    expect(nextDeclaration('2026-12-10', ['2026-11']).deadline).toBe('2027-01-15')
    expect(nextDeclaration('2026-12-10', ['2026-11', '2026-12']).deadline).toBe('2027-02-15')
    expect(nextDeclaration('2026-08-01').period).toBe('2026-09')
  })
})

describe('declarationStatus', () => {
  it('returns nothing before the first period has closed', () => {
    // September 2026 is the ledger's first period; it is not declarable yet.
    expect(declarationStatus(at('2026-09-19'))).toBeNull()
  })

  it('counts down to the window opening before the 5th', () => {
    const status = declarationStatus(at('2026-10-02'))!
    expect(status.period).toBe('2026-09')
    expect(status.deadline).toBe('2026-10-15')
    expect(status.windowOpen).toBe(false)
    expect(status.daysUntilOpen).toBe(3)
    expect(status.severity).toBe('muted')
  })

  it('opens on the 5th with warning severity', () => {
    const status = declarationStatus(at('2026-10-05'))!
    expect(status.windowOpen).toBe(true)
    expect(status.daysLeft).toBe(10)
    expect(status.severity).toBe('warning')
  })

  it('stays warning through the 10th and becomes danger after it', () => {
    expect(declarationStatus(at('2026-10-09'))!.severity).toBe('warning')
    expect(declarationStatus(at('2026-10-10'))!.severity).toBe('warning')
    expect(declarationStatus(at('2026-10-11'))!.severity).toBe('danger')
    expect(declarationStatus(at('2026-10-14'))!.severity).toBe('danger')
  })

  it('is still open, and dangerous, on the deadline itself', () => {
    const status = declarationStatus(at('2026-10-15'))!
    expect(status.daysLeft).toBe(0)
    expect(status.windowOpen).toBe(true)
    expect(status.severity).toBe('danger')
  })

  it('does not roll a weekend deadline forward', () => {
    // 15 November 2026 is a Sunday; the deadline stands.
    const status = declarationStatus(at('2026-11-15'))!
    expect(status.deadline).toBe('2026-11-15')
    expect(status.daysLeft).toBe(0)
    expect(status.severity).toBe('danger')
  })

  it('goes overdue the day after the deadline', () => {
    const status = declarationStatus(at('2026-10-16'))!
    expect(status.period).toBe('2026-09')
    expect(status.daysLeft).toBe(-1)
    expect(status.windowOpen).toBe(false)
    expect(status.severity).toBe('overdue')
  })

  it('reports filed periods as done at any point in the cycle', () => {
    expect(declarationStatus(at('2026-10-06'), ['2026-09'])!.severity).toBe('filed')
    expect(declarationStatus(at('2026-10-20'), ['2026-09'])!.severity).toBe('filed')
  })

  it('moves to the next period once the month turns', () => {
    const status = declarationStatus(at('2026-11-07'), ['2026-09'])!
    expect(status.period).toBe('2026-10')
    expect(status.filed).toBe(false)
    expect(status.severity).toBe('warning')
  })

  it('crosses the year boundary', () => {
    const status = declarationStatus(at('2027-01-10'))!
    expect(status.period).toBe('2026-12')
    expect(status.deadline).toBe('2027-01-15')
    expect(status.severity).toBe('warning')
  })
})
