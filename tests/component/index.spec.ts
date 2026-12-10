import { clearNuxtData } from '#app'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import IndexPage from '~/pages/index.vue'

let totalEur: string | null = null
let nearLimit = false
enableAutoUnmount(afterEach)

registerEndpoint('/api/filings', () => [])
registerEndpoint('/api/analytics', () => ({
  asOfDate: '2026-10-06',
  selectedYear: 2026,
  availableYears: [2026],
  thresholds: {
    sbs500k: {
      usedGel: nearLimit ? '400000' : '125260.76',
      limitGel: '500000',
      remainingGel: nearLimit ? '100000' : '374739.24',
      percentUsed: nearLimit ? '80' : '25.05',
      severity: nearLimit ? 'warning' : 'normal',
      windowStart: '2026-01-01',
      windowEnd: '2026-12-31',
    },
    vat100k: {
      usedGel: '125260.76',
      limitGel: '100000',
      remainingGel: '0',
      percentUsed: '125.26',
      severity: 'exceeded',
      windowStart: '2025-11-01',
      windowEnd: '2026-10-06',
    },
  },
  taxReserve: {
    totalReserveGel: '1252.6076',
    unfiledClosedGel: '2.6076',
    accruingCurrentMonthGel: '1250',
    items: [],
  },
  yearSummary: {
    year: 2026,
    transactionCount: 5,
    totalGel: '125260.76',
    taxGel: '1252.6076',
    totalUsd: '10551.2',
    totalEur: '0',
    hasEur: false,
    months: [],
  },
  rolling12m: {
    transactionCount: 5,
    totalGel: '125260.76',
    taxGel: '1252.6076',
    totalUsd: '10551.2',
    totalEur: '0',
    hasEur: false,
    months: [],
    fx: { usd: null, eur: null },
  },
}))
registerEndpoint('/api/reports/2026-09', () => ({
  month: '2026-09',
  transactionCount: 1,
  totalUsd: '100',
  totalEur: null,
  totalGel: '260.76',
  taxDueGel: '2.6076',
  hasEur: false,
}))
registerEndpoint('/api/records', () => ({
  items: ['2026-10-05', '2026-10-04', '2026-10-03', '2026-10-02'].map((date, index) => ({
    id: `11111111-1111-4111-8111-00000000000${index + 1}`,
    date,
    notes: null,
    invoiceNumber: null,
    amount: '100',
    currency: 'USD',
    gelAmount: '270',
  })),
  total: 4,
  page: 1,
  perPage: 10,
  totals: {
    totalUsd: '10451.2',
    totalEur: totalEur ?? '0',
    totalGel: '125000',
    hasEur: totalEur !== null,
  },
}))

beforeEach(() => {
  totalEur = null
  nearLimit = false
  clearNuxtData()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-10-06T09:00:00+04:00'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('index page', () => {
  it('leads with the filing deadline and shows the three most recent entries', async () => {
    const page = await mountSuspended(IndexPage)
    expect(page.get('h1').text()).toBe('Due in 9 days')
    expect(page.get('.hero-filing-period').text()).toContain('September 2026 declaration')
    expect(page.get('.recent-records a').attributes('href')).toBe(
      '/ledger?month=2026-10&record=11111111-1111-4111-8111-000000000001',
    )
    expect(page.findAll('.recent-records time').map((date) => date.attributes('datetime'))).toEqual(
      ['2026-10-05', '2026-10-04', '2026-10-03'],
    )
  })

  it('keeps filing actions in the hero and record actions with recent records', async () => {
    const page = await mountSuspended(IndexPage)
    const banner = page.get('header')

    expect(banner.get('img').attributes('src')).toBe('/declaration-calendar.webp')
    expect(banner.get('.snapshot-period time').attributes('datetime')).toBe('2026-10')
    expect(banner.text()).toContain('Submit by 15 Oct 2026')
    expect(banner.get('[data-testid="declaration-prepare"]').attributes('href')).toBe(
      '/declaration-assistant?month=2026-09',
    )
    expect(banner.get('[data-testid="declaration-view"]').attributes('href')).toBe(
      '/ledger?month=2026-09',
    )
    expect(banner.get('[data-testid="declaration-mark"]').text()).toBe('Mark as filed')
    expect(banner.get('[data-testid="declaration-amount"]').text()).toBe('₾ 2.61')
    expect(banner.find('[data-testid="add-record-recent"]').exists()).toBe(false)
    const recent = page.get('.recent-records')
    expect(recent.get('[data-testid="add-record-recent"]').text()).toContain('Add record')
    expect(recent.get('[data-testid="view-in-ledger"]').attributes('href')).toBe(
      '/ledger?month=2026-10',
    )
    expect(page.findAll('[data-testid="declaration-banner"]')).toHaveLength(1)
    expect(banner.findAll('dt').map((label) => label.text())).toEqual([
      'Turnover USD',
      'Turnover GEL',
      'Tax due (1%)',
    ])
    expect(banner.get('[data-testid="tile-usd"]').text()).toContain('$ 10,451.20')
    expect(banner.find('[data-testid="tile-eur"]').exists()).toBe(false)
    expect(banner.get('[data-testid="tile-gel"]').text()).toContain('₾ 125K')
    expect(banner.get('[data-testid="tile-tax"]').text()).toContain('₾ 1,250.00')
    expect(page.findAll('[data-testid="overview-grid"]')).toHaveLength(1)
  })

  it('shows EUR alongside USD before the GEL turnover and tax', async () => {
    totalEur = '1250.50'
    const page = await mountSuspended(IndexPage)
    const totals = page.get('[data-testid="overview-grid"]')
    expect(totals.findAll('dt').map((label) => label.text())).toEqual([
      'Turnover USD',
      'Turnover EUR',
      'Turnover GEL',
      'Tax due (1%)',
    ])
    expect(totals.get('[data-testid="tile-eur"] dd').text()).toBe('€ 1,250.50')
  })

  it('summarizes the annual tax limit below the warning threshold', async () => {
    const page = await mountSuspended(IndexPage)
    const bar = page.get('[data-testid="home-sbs-threshold"]')
    expect(bar.text()).toContain('2026 1% tax limit')
    expect(bar.get('[data-testid="threshold-percent"]').text()).toBe('25.05%')
    expect(bar.classes()).toContain('is-summary')
    expect(bar.find('.overview-mesh').exists()).toBe(false)
    expect(bar.find('[data-testid="threshold-remaining"]').exists()).toBe(false)
    expect(bar.get('[data-testid="threshold-analytics-link"]').attributes('href')).toBe(
      '/analytics',
    )
  })

  it('expands the annual tax limit and adds its mesh at 80%', async () => {
    nearLimit = true
    const page = await mountSuspended(IndexPage)
    const card = page.get('[data-testid="home-sbs-threshold"]')
    expect(card.classes()).not.toContain('is-summary')
    expect(card.get('[data-testid="threshold-percent"]').text()).toBe('80%')
    expect(card.get('[data-testid="threshold-status"]').text()).toBe('Getting close')
    expect(card.get('[data-testid="threshold-remaining"]').text()).toBe('₾ 100,000.00')
    expect(card.find('.overview-mesh').exists()).toBe(true)
  })
})
