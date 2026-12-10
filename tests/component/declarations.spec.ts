import { clearNuxtData } from '#app'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DeclarationsPage from '~/pages/declarations.vue'

let filings: Array<{ period: string; filedAt: string }> = []
const defaults = { totalUsd: '2000', totalEur: '250' }
let turnover: { totalUsd: string; totalEur: string | null } = defaults

registerEndpoint('/api/filings', () => filings)
registerEndpoint('/api/reports/2026-09', () => ({
  month: '2026-09',
  transactionCount: 2,
  ...turnover,
  totalGel: '6200',
  taxDueGel: '62',
  hasEur: turnover.totalEur !== null,
}))
enableAutoUnmount(afterEach)

beforeEach(() => {
  clearNuxtData()
  filings = []
  turnover = defaults
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-10-10T09:00:00+04:00'))
})

afterEach(() => vi.useRealTimers())

describe('declarations page', () => {
  it('lists filed periods with their submission dates', async () => {
    filings = [
      { period: '2026-09', filedAt: '2026-10-06T10:00:00.000Z' },
      { period: '2026-08', filedAt: '2026-09-08T12:00:00.000Z' },
    ]

    const page = await mountSuspended(DeclarationsPage)

    expect(page.findAll('[data-testid="declaration-row"]')).toHaveLength(2)
    expect(page.get('[data-testid="declarations-table"]').text()).toContain('September 2026')
    expect(page.get('[data-testid="declarations-table"]').text()).toContain('October 6, 2026')
    expect(page.get('a[href="/ledger?month=2026-09"]').exists()).toBe(true)
  })

  it('labels the pending return and groups the foreign currencies before GEL', async () => {
    const page = await mountSuspended(DeclarationsPage)
    await flushPromises()
    expect(page.get('.hero-filing-period').text()).toContain('Pending declaration')
    const facts = page.get('.declaration-facts')
    expect(facts.findAll('dt').map((label) => label.text())).toEqual([
      'Filing window · Tbilisi',
      'Turnover',
      'Turnover GEL',
      'Estimated tax (1%)',
    ])
    expect(
      facts
        .findAll('dd')
        .slice(1)
        .map((value) => value.text()),
    ).toEqual(['$ 2,000.00', '€ 250.00', '₾ 6,200.00', '₾ 62.00'])
  })

  it.each([
    { totalUsd: '0.00', totalEur: '250', expected: '€ 250.00' },
    { totalUsd: '0.00', totalEur: null, expected: '$ 0.00' },
  ])(
    'shows a single turnover row when $expected is the only amount to show',
    async ({ totalUsd, totalEur, expected }) => {
      turnover = { totalUsd, totalEur }
      const page = await mountSuspended(DeclarationsPage)
      await flushPromises()
      const facts = page.get('.declaration-facts')
      expect(facts.findAll('dd')).toHaveLength(4)
      expect(facts.findAll('dd')[1]?.text()).toBe(expected)
    },
  )

  it('links an empty history to the declaration assistant', async () => {
    const page = await mountSuspended(DeclarationsPage)

    expect(page.get('[data-testid="declarations-empty"]').text()).toContain(
      'No filed declarations yet',
    )
    expect(page.get('header a[href^="/declaration-assistant?month="]').text()).toContain(
      'Prepare declaration',
    )
  })
})
