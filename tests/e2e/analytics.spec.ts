import { expect, test } from '@playwright/test'

test('navigates from Home to Analytics and inspects thresholds, annual totals and charts', async ({
  page,
}) => {
  const months = [
    '2025-12',
    '2026-01',
    '2026-02',
    '2026-03',
    '2026-04',
    '2026-05',
    '2026-06',
    '2026-07',
    '2026-08',
    '2026-09',
    '2026-10',
    '2026-11',
  ].map((month) => ({
    month,
    transactionCount: month === '2026-10' ? 1 : 0,
    filed: month === '2026-09',
    totalGel: month === '2026-10' ? '85000' : '0',
    taxDueGel: month === '2026-10' ? '850' : '0',
    totalUsd: month === '2026-10' ? '31481.48' : '0',
    totalEur: '0',
    effectiveUsdRate: month === '2026-10' ? '2.7' : null,
    effectiveEurRate: null,
  }))

  await page.route(/\/api\/records/, async (route) => {
    await route.fulfill({
      json: {
        items: [],
        total: 0,
        page: 1,
        perPage: 10,
        totals: { totalUsd: '0', totalEur: '0', totalGel: '0', hasEur: false },
      },
    })
  })
  await page.route('**/api/filings', async (route) => {
    await route.fulfill({ json: [] })
  })
  await page.route(/\/api\/reports\//, async (route) => {
    await route.fulfill({
      json: {
        month: '2026-10',
        transactionCount: 1,
        totalUsd: '31481.48',
        totalEur: null,
        totalGel: '85000',
        taxDueGel: '850',
        hasEur: false,
      },
    })
  })
  await page.route(/\/api\/analytics/, async (route) => {
    await route.fulfill({
      json: {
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
          unfiledClosedGel: '850',
          accruingCurrentMonthGel: '0',
          items: [{ period: '2026-10', turnoverGel: '85000', taxDueGel: '850', state: 'overdue' }],
        },
        yearSummary: {
          year: 2026,
          transactionCount: 1,
          totalGel: '85000',
          taxGel: '850',
          totalUsd: '31481.48',
          totalEur: '0',
          hasEur: false,
          months,
        },
        rolling12m: {
          transactionCount: 1,
          totalGel: '85000',
          taxGel: '850',
          totalUsd: '31481.48',
          totalEur: '0',
          hasEur: false,
          months,
          fx: {
            usd: {
              weightedAvgRate: '2.7',
              minRate: '2.7',
              maxRate: '2.7',
              latestRate: '2.7',
            },
            eur: null,
          },
        },
      },
    })
  })

  await page.goto('/')
  const homeCap = page.getByTestId('home-sbs-threshold')
  await expect(homeCap).toBeVisible()
  await expect(homeCap.getByTestId('threshold-percent')).toHaveText('17%')

  await homeCap.getByTestId('threshold-analytics-link').click()
  await expect(page).toHaveURL(/\/analytics$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Analytics')

  await expect(page.getByTestId('sbs-threshold-card')).toContainText('415,000.00')
  await expect(page.getByTestId('vat-threshold-card')).toContainText('85%')
  await expect(page.getByTestId('vat-threshold-card').getByTestId('threshold-note')).toContainText(
    'accountant',
  )
  await expect(page.getByTestId('tax-reserve-card')).toHaveCount(0)
  const totals = page.getByTestId('year-summary-grid')
  await expect(totals.locator('article')).toHaveCount(4)
  await expect(totals.locator('article').first()).toHaveAttribute('data-testid', 'ytd-usd')
  await expect(totals.getByTestId('ytd-tax')).toContainText('850.00')
  await expect(totals.getByTestId('ytd-eur')).toHaveCount(0)
  await expect(page.getByTestId('bar-2026-10')).toBeVisible()
  await expect(page.getByTestId('fx-avg-usd')).toContainText('2.7000')
})
