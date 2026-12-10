import { expect, test } from '@playwright/test'

const verifiedResult = {
  month: '2026-09',
  checkedAt: '2026-10-05T12:00:00.000Z',
  records: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      date: '2026-09-10',
      amount: '2000',
      currency: 'USD',
      storedRate: '2.7',
      storedRateValidFrom: '2026-09-10T00:00:00.000Z',
      storedGelAmount: '5400',
      freshRate: '2.7',
      freshRateValidFrom: '2026-09-10T00:00:00.000Z',
      freshGelAmount: '5400',
      status: 'verified',
      issues: [],
      error: null,
    },
  ],
  verification: {
    status: 'verified',
    verifiedCount: 1,
    mismatchCount: 0,
    unavailableCount: 0,
  },
  totals: { monthlyGel: '5400', yearToDateGel: '9400', taxDueGel: '54' },
  fields: {
    field15: '9400',
    field18: '0',
    field19: '0',
    field20: '5400',
    field21: '0',
    field25: '0',
    expectedField26: '54',
  },
}

test.describe('declaration assistant', () => {
  test('moves the entry values into picture-in-picture and restores them on close', async ({
    page,
  }) => {
    await page.route('**/api/declaration-assistant/2026-09', (route) =>
      route.fulfill({ json: verifiedResult }),
    )
    await page.goto('/declaration-assistant?month=2026-09')
    test.skip(
      !(await page.evaluate(() => Boolean(Reflect.get(window, 'documentPictureInPicture')))),
      'Document Picture-in-Picture is unavailable',
    )
    await page.getByTestId('assistant-continue-values').click()
    await page.getByRole('button', { name: 'Float values' }).click()
    await expect(page.getByRole('button', { name: 'Return values to page' })).toBeVisible()

    await expect
      .poll(() =>
        page.evaluate(() => {
          const floating = Reflect.get(window, 'documentPictureInPicture').window as Window | null
          return floating?.document.querySelector('[data-testid="assistant-field-20"]')?.textContent
        }),
      )
      .toContain('5400.00')

    await page.evaluate(() => Reflect.get(window, 'documentPictureInPicture').window.close())
    await expect(page.getByTestId('assistant-copy-20')).toBeVisible()
  })

  test('copies from a regular pop-up when picture-in-picture is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'documentPictureInPicture', { value: undefined })
    })
    await page.route('**/api/declaration-assistant/2026-09', (route) =>
      route.fulfill({ json: verifiedResult }),
    )
    await page.goto('/declaration-assistant?month=2026-09')
    await page.getByTestId('assistant-continue-values').click()

    const popupReady = page.waitForEvent('popup')
    await page.getByRole('button', { name: 'Open values window' }).click()
    const popup = await popupReady
    const table = popup.getByRole('table', { name: 'Declaration fields' })
    await expect(table.getByRole('rowheader').first()).toHaveText('15')
    await expect(table.getByTestId('assistant-field-15-before')).toHaveText('₾ 4000.00')
    await expect(table.getByTestId('assistant-field-15-after')).toHaveText('₾ 9400.00')
    await popup.evaluate(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        value: async (value: string) => sessionStorage.setItem('test-clipboard', value),
      })
    })
    await popup.getByTestId('assistant-copy-20').click()
    await expect
      .poll(() => popup.evaluate(() => sessionStorage.getItem('test-clipboard')))
      .toBe('5400.00')

    await page.getByRole('button', { name: 'Back to verification' }).click()
    await expect.poll(() => popup.isClosed()).toBe(true)
  })

  test('changes the filing window and totals when a different income month is selected', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-11-22T08:00:00Z'))
    await page.route('**/api/filings', (route) =>
      route.fulfill({ json: [{ period: '2026-10', filedAt: '2026-11-09T08:00:00Z' }] }),
    )
    await page.route('**/api/reports/*', (route) => {
      const month = new URL(route.request().url()).pathname.split('/').pop()
      const november = month === '2026-11'
      return route.fulfill({
        json: {
          month,
          transactionCount: 1,
          totalUsd: november ? '1000' : '2000',
          totalEur: null,
          hasEur: false,
          totalGel: november ? '2700' : '5400',
          taxDueGel: november ? '27' : '54',
        },
      })
    })
    await page.route('**/api/declaration-assistant/2026-09', (route) =>
      route.fulfill({ json: verifiedResult }),
    )

    await page.goto('/declaration-assistant')
    const banner = page.locator('.overview-hero')
    const selector = banner.getByRole('combobox', { name: 'Reporting month' })
    await expect(banner.getByRole('heading')).toHaveText('November 2026 return')
    await expect(banner).toContainText('2,700.00')
    await selector.click()
    await page.getByRole('option', { name: 'September 2026' }).click()
    await expect(page).toHaveURL(/month=2026-09$/)
    await expect(banner.getByRole('heading')).toHaveText('September 2026 return')
    await expect(banner.locator('time').last()).toHaveAttribute('datetime', '2026-10-15')
    await expect(banner).toContainText('5,400.00')
    await banner.getByRole('button', { name: 'Check this month' }).click()
    await expect(banner.getByText('Tax due (1%)', { exact: true })).toBeVisible()
    await selector.click()
    await page.getByRole('option', { name: 'November 2026' }).click()
    await expect(banner).toContainText('2,700.00')
    await expect(banner).not.toContainText('Year-to-date')
    await expect(banner.getByRole('button', { name: 'Check this month' })).toBeEnabled()
  })

  test('verifies records and guides the filing and payment flow', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        value: async (value: string) => sessionStorage.setItem('test-clipboard', value),
      })
    })
    await page.route('**/api/declaration-assistant/2026-09', (route) =>
      route.fulfill({ json: verifiedResult }),
    )
    await page.route('**/api/filings/2026-09', (route) => route.fulfill({ json: { ok: true } }))

    await page.goto('/declaration-assistant?month=2026-09')

    await expect(page.getByTestId('assistant-verification-success')).toContainText(
      'All 1 records match NBG',
    )
    const banner = page.locator('.overview-hero')
    await expect(banner.locator('img')).toHaveAttribute('src', '/declaration-calculator.webp')
    await expect(banner.getByRole('heading')).toHaveText('September 2026 return')
    await expect(banner.getByText('$ 2,000.00', { exact: true })).toBeVisible()
    await expect(banner.getByText('€ 0.00', { exact: true })).toHaveCount(0)
    await expect(banner.getByText('₾ 5,400.00', { exact: true })).toBeVisible()
    await expect(banner.getByText('Year-to-date GEL', { exact: true })).toHaveCount(0)
    await expect(banner.locator('time').last()).toHaveAttribute('datetime', '2026-10-15')
    await expect(page.getByRole('table')).toContainText('10.09.2026')
    await expect(page.getByRole('table')).toContainText('2,000.00 USD')
    await page.getByTestId('assistant-continue-values').click()

    const field15 = page.getByTestId('assistant-field-15')
    const field20 = page.getByTestId('assistant-field-20')
    const table = page.getByRole('table', { name: 'Declaration fields' })
    await expect(table.getByRole('rowheader').first()).toHaveText('15')
    await expect(field15.getByTestId('assistant-field-15-before')).toHaveText('₾ 4000.00')
    await expect(field20.getByTestId('assistant-field-15-after')).toHaveText('₾ 9400.00')
    await expect(page.getByTestId('assistant-copy-15')).toHaveCount(0)
    await page.getByTestId('assistant-copy-20').click()
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem('test-clipboard')))
      .toBe('5400.00')
    await expect(page.getByRole('button', { name: 'Copy all' })).toHaveCount(0)

    const instructions = page.getByRole('heading', { name: 'Fill the return on rs.ge' })
    await expect(instructions).toBeVisible()
    expect((await instructions.boundingBox())!.y).toBeLessThan((await table.boundingBox())!.y)

    await page.getByTestId('assistant-submitted').click()
    await expect(page.getByTestId('assistant-payment-step')).toContainText(
      'September 2026 marked as filed',
    )
    await expect(page.getByTestId('assistant-payment-step')).toContainText('101001000')
    await expect(banner.getByText('Marked as filed')).toBeVisible()
  })

  test('blocks declaration values when a fresh rate does not match', async ({ page }) => {
    await page.route('**/api/declaration-assistant/2026-09', (route) =>
      route.fulfill({
        json: {
          ...verifiedResult,
          records: [
            {
              ...verifiedResult.records[0],
              freshRate: '2.8',
              freshGelAmount: '5600',
              status: 'mismatch',
              issues: ['rate_changed', 'conversion_mismatch'],
            },
          ],
          verification: {
            status: 'mismatch',
            verifiedCount: 0,
            mismatchCount: 1,
            unavailableCount: 0,
          },
        },
      }),
    )

    await page.goto('/declaration-assistant?month=2026-09')

    await expect(page.getByTestId('assistant-verification-problem')).toBeVisible()
    await expect(page.locator('.declaration-facts')).not.toContainText('5,400.00')
    await expect(page.locator('.overview-hero')).toContainText('Verify the records')
    await expect(page.getByTestId('assistant-continue-values')).toBeDisabled()
    await expect(page.getByRole('link', { name: 'Review record' })).toHaveAttribute(
      'href',
      /\/ledger\?month=2026-09&record=/,
    )
  })
})
