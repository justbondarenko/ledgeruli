import { clearNuxtData } from '#app'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import AnalyticsPage from '~/pages/analytics.vue'
import { rollingMonths } from '#shared/utils/dates'

enableAutoUnmount(afterEach)

const months12m = rollingMonths('2026-11', 12).map((month) => ({
  month,
  transactionCount: month === '2026-09' ? 1 : month === '2026-10' ? 2 : month === '2026-11' ? 1 : 0,
  filed: month === '2025-12',
  totalGel: month === '2026-09' ? '2800' : month === '2026-10' ? '82000' : month === '2026-11' ? '3000' : '0',
  taxDueGel: month === '2026-09' ? '28' : month === '2026-10' ? '820' : month === '2026-11' ? '30' : '0',
  totalUsd: month === '2026-09' ? '1000' : month === '2026-10' ? '30000' : '0',
  totalEur: month === '2026-11' ? '1000' : '0',
  effectiveUsdRate: month === '2026-09' ? '2.8' : month === '2026-10' ? '2.7333' : null,
  effectiveEurRate: month === '2026-11' ? '3' : null,
}))

registerEndpoint('/api/analytics', () => ({
  asOfDate: '2026-11-25',
  selectedYear: 2026,
  availableYears: [2026],
  thresholds: {
    sbs500k: {
      usedGel: '85000',
      limitGel: '500000',
      remainingGel: '415000',
      percentUsed: '17',
      severity: 'normal',
      windowStart: '2026-01-01',
      windowEnd: '2026-12-31',
    },
    vat100k: {
      usedGel: '85000',
      limitGel: '100000',
      remainingGel: '15000',
      percentUsed: '85',
      severity: 'warning',
      windowStart: '2025-12-01',
      windowEnd: '2026-11-25',
    },
  },
  taxReserve: {
    totalReserveGel: '850',
    unfiledClosedGel: '820',
    accruingCurrentMonthGel: '30',
    items: [
      { period: '2026-10', turnoverGel: '82000', taxDueGel: '820', state: 'overdue' },
      { period: '2026-11', turnoverGel: '3000', taxDueGel: '30', state: 'accruing' },
    ],
  },
  yearSummary: {
    year: 2026,
    transactionCount: 3,
    totalGel: '85000',
    taxGel: '850',
    totalUsd: '30000',
    totalEur: '1000',
    hasEur: true,
    months: months12m,
  },
  rolling12m: {
    transactionCount: 3,
    totalGel: '85000',
    taxGel: '850',
    totalUsd: '30000',
    totalEur: '1000',
    hasEur: true,
    months: months12m,
    fx: {
      usd: {
        weightedAvgRate: '2.7333',
        minRate: '2.7',
        maxRate: '2.8',
        latestRate: '2.7',
      },
      eur: {
        weightedAvgRate: '3',
        minRate: '3',
        maxRate: '3',
        latestRate: '3',
      },
    },
  },
}))

beforeEach(() => {
  clearNuxtData()
})

describe('analytics page', () => {
  it('renders both thresholds, accountant VAT warning, annual totals, turnover bars and FX trends', async () => {
    const page = await mountSuspended(AnalyticsPage)

    expect(page.get('h1').text()).toBe('Analytics')
    expect(page.find('[data-slot="page-header"] p').exists()).toBe(false)
    expect(page.find('[data-slot="page-header"] .page-eyebrow').exists()).toBe(false)

    const sbs = page.get('[data-testid="sbs-threshold-card"]')
    const progress = sbs.get('[role="progressbar"]')
    expect(progress.get('[data-testid="threshold-percent"]').text()).toBe('17%')
    expect(progress.attributes('aria-valuetext')).toBe('17%')
    expect(sbs.get('[data-testid="threshold-remaining"]').text()).toContain('₾ 415,000.00')

    const vat = page.get('[data-testid="vat-threshold-card"]')
    expect(vat.attributes('data-severity')).toBe('warning')
    expect(vat.get('[data-testid="threshold-note"]').text()).toContain('accountant')

    expect(page.find('[data-testid="tax-reserve-card"]').exists()).toBe(false)
    const totals = page.get('[data-testid="year-summary-grid"]')
    expect(totals.findAll('article').map((card) => card.attributes('data-testid'))).toEqual([
      'ytd-usd', 'ytd-eur', 'ytd-gel', 'ytd-tax', 'ytd-count',
    ])
    expect(totals.get('[data-testid="ytd-gel"]').text()).toContain('85,000.00')
    expect(totals.get('[data-testid="ytd-tax"]').text()).toContain('850.00')
    expect(totals.get('[data-testid="ytd-eur"]').text()).toContain('1,000.00')

    expect(page.findAll('[data-testid="turnover-bars"] > button')).toHaveLength(12)
    expect(page.get('[data-testid="fx-y-axis"]').exists()).toBe(true)
    expect(page.get('[data-testid="fx-avg-usd"]').text()).toContain('₾ 2.7333')
    expect(page.get('[data-testid="fx-avg-eur"]').text()).toContain('₾ 3.0000')
    expect(page.get('.fx-sparkline').attributes('preserveAspectRatio')).toBeUndefined()

    // Hovering an earlier point updates crosshair, tooltip, and detail bar
    expect(page.get('[data-testid="fx-selected-rate"]').text()).toContain('₾ 2.7333')
    await page.get('[data-testid="fx-point-2026-09"]').trigger('mouseenter')
    expect(page.get('[data-testid="fx-selected-rate"]').text()).toContain('₾ 2.8000')
    expect(page.get('[data-testid="fx-hover-tooltip"]').text()).toContain('₾ 2.8000')
  })
})
