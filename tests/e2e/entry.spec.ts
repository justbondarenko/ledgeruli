import { expect, test } from '@playwright/test'

const savedRecord = {
  id: '748b732b-6a9b-4a4b-a61b-a1f1144566d4',
  date: '2026-09-18',
  amount: '100',
  currency: 'USD',
  rate: '2.6076',
  rateValidFrom: '2026-09-18T00:00:00.000Z',
  gelAmount: '260.76',
  notes: null,
  attachments: [],
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
}

async function completeRequiredFields(page: import('@playwright/test').Page) {
  await page.getByLabel('Amount').fill('100')
}

async function openForm(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.getByTestId('add-record-recent').click()
  await expect(page.locator('form')).toHaveAttribute('data-hydrated', 'true')
}

test('keeps the form usable at desktop and mobile widths', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 })
  await openForm(page)

  const desktopWidth = await page
    .getByTestId('create-dialog')
    .evaluate((element) => element.getBoundingClientRect().width)
  expect(desktopWidth).toBeGreaterThan(500)

  await page.setViewportSize({ width: 390, height: 844 })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('changes currency from the amount field dropdown', async ({ page }) => {
  await openForm(page)

  await page.getByTestId('currency-trigger').click()
  await page.getByRole('menuitem', { name: /^EUR/ }).click()

  await expect(page.getByTestId('currency-trigger')).toContainText('EUR')
  await expect(page.getByTestId('currency-trigger')).toHaveAttribute(
    'aria-label',
    'Currency: EUR. Change currency',
  )
})

test('saves a record and confirms it, closing the dialog', async ({ page }) => {
  await page.route('**/api/records', async (route) => {
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify(savedRecord),
    })
  })
  await openForm(page)
  await completeRequiredFields(page)

  await page.getByRole('button', { name: 'Save record' }).click()

  await expect(page.getByText('Record saved.')).toBeVisible()
  await expect(page.getByTestId('create-dialog')).toBeHidden()
})

test('blocks an invalid record before making a request', async ({ page }) => {
  let requestCount = 0
  await page.route('**/api/records', async (route) => {
    requestCount += 1
    await route.abort()
  })
  await openForm(page)

  await page.getByRole('button', { name: 'Save record' }).click()

  await expect(page.getByText('Enter a valid amount greater than zero.')).toBeVisible()
  expect(requestCount).toBe(0)
})

test('shows a rate failure and retries the save', async ({ page }) => {
  let attempts = 0
  await page.route('**/api/records', async (route) => {
    attempts += 1
    if (attempts === 1) {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({
          statusCode: 502,
          data: {
            error: {
              code: 'NBG_NETWORK_ERROR',
              message: 'The NBG rate service could not be reached.',
            },
          },
        }),
      })
      return
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify(savedRecord),
    })
  })
  await openForm(page)
  await completeRequiredFields(page)

  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByTestId('save-error')).toContainText(
    'The NBG rate service could not be reached.',
  )

  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('Record saved.')).toBeVisible()
  expect(attempts).toBe(2)
})

test('displays exchange rate under amount and converts entered amount', async ({ page }) => {
  await page.route('**/api/rate**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        date: '2026-09-18',
        currency: 'USD',
        rate: '2.6076',
        validFromDate: '2026-09-18T00:00:00.000Z',
      }),
    })
  })
  await openForm(page)

  // Attachments field should appear before Notes
  const labels = await page.locator('label').allInnerTexts()
  const cleanLabels = labels.map((l) => l.replace(/\s+/g, ' ').trim())
  const attachmentsIndex = cleanLabels.findIndex((l) => l.includes('Attachments'))
  const notesIndex = cleanLabels.findIndex((l) => l.includes('Notes'))
  expect(attachmentsIndex).toBeGreaterThan(-1)
  expect(notesIndex).toBeGreaterThan(-1)
  expect(attachmentsIndex).toBeLessThan(notesIndex)

  // Rate and converted dash
  await expect(page.getByTestId('nbg-rate')).toContainText('1 USD = 2.6076 GEL')
  await expect(page.getByTestId('converted-amount')).toContainText('—')

  // Amount entered
  await page.getByLabel('Amount').fill('150')
  await expect(page.getByTestId('converted-amount')).toContainText('391.14 GEL')
})
