import { expect, test } from '@playwright/test'

const mockRecords = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    date: '2026-09-18',
    amount: '100',
    currency: 'USD',
    rate: '2.6076',
    rateValidFrom: '2026-09-18T00:00:00.000Z',
    gelAmount: '260.76',
    notes: 'Invoice 001',
    attachments: [
      {
        id: 'att-1',
        filename: 'contract.pdf',
        contentType: 'application/pdf',
        size: 2048,
      },
    ],
    createdAt: '2026-09-18T10:00:00.000Z',
    updatedAt: '2026-09-18T10:00:00.000Z',
  },
]

async function waitForHydration(page: import('@playwright/test').Page) {
  await page.waitForSelector('[data-hydrated="true"]')
}

/** The records endpoint returns a page, with the period's totals alongside. */
function recordsPage(items: typeof mockRecords) {
  const totals = items.reduce(
    (running, record) => ({
      totalUsd:
        record.currency === 'USD'
          ? String(Number(running.totalUsd) + Number(record.amount))
          : running.totalUsd,
      totalEur:
        record.currency === 'EUR'
          ? String(Number(running.totalEur) + Number(record.amount))
          : running.totalEur,
      totalGel: String(Number(running.totalGel) + Number(record.gelAmount)),
      hasEur: running.hasEur || record.currency === 'EUR',
    }),
    { totalUsd: '0', totalEur: '0', totalGel: '0', hasEur: false },
  )
  return { items, total: items.length, page: 1, perPage: 15, totals }
}

test.describe('ledger page e2e', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/\/api\/rate/, async (route) => {
      await route.fulfill({
        json: {
          rate: '2.6076',
          validFromDate: '2026-09-18T00:00:00.000Z',
        },
      })
    })
  })

  test('renders ledger table on desktop and cards on mobile', async ({ page }) => {
    await page.route(/\/api\/records/, async (route) => {
      await route.fulfill({ json: recordsPage(mockRecords) })
    })

    // Desktop
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/ledger')
    await waitForHydration(page)

    await expect(page.locator('[data-testid="desktop-ledger-table"]')).toBeVisible()
    await expect(page.locator('[data-testid="mobile-ledger-cards"]')).toBeHidden()
    await expect(
      page.locator('[data-testid="desktop-ledger-table"]').getByText('$ 100.00'),
    ).toBeVisible()
    await expect(
      page.locator('[data-testid="desktop-ledger-table"]').getByText('₾ 260.76'),
    ).toBeVisible()

    // Mobile
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('[data-testid="mobile-ledger-cards"]')).toBeVisible()
    await expect(page.locator('[data-testid="desktop-ledger-table"]')).toBeHidden()
    await expect(
      page.locator('[data-testid="mobile-ledger-cards"]').getByText('$ 100.00'),
    ).toBeVisible()
    await expect(
      page.locator('[data-testid="mobile-ledger-cards"]').getByText('₾ 260.76'),
    ).toBeVisible()
  })

  test('uses numeric page sizes and pages through the ledger', async ({ page }) => {
    const records = Array.from({ length: 18 }, () => ({
      ...mockRecords[0]!,
      id: crypto.randomUUID(),
    }))
    const all = recordsPage(records)
    await page.route('**/api/records?*', (route) => {
      const params = new URL(route.request().url()).searchParams
      const number = Number(params.get('page'))
      const size = Number(params.get('perPage'))
      return route.fulfill({
        json: {
          ...all,
          page: number,
          perPage: size,
          items: records.slice((number - 1) * size, number * size),
        },
      })
    })
    await page.goto('/ledger')
    const range = page.getByTestId('pagination-range')
    const previous = page.getByRole('button', { name: 'Previous page' })
    const next = page.getByRole('button', { name: 'Next page' })
    await expect(range).toHaveText('1–15 of 18')
    await expect(previous).toBeDisabled()
    const cornerRadius = await previous.evaluate((button) => getComputedStyle(button).borderRadius)
    await expect(next).toHaveCSS('border-radius', cornerRadius)
    await next.click()
    await expect(range).toHaveText('16–18 of 18')
    await expect(next).toBeDisabled()
    await previous.click()
    await expect(range).toHaveText('1–15 of 18')
    const size = page.getByRole('combobox', { name: 'Number of records per page' })
    await expect(size).toHaveText('15')
    await size.click()
    await expect(page.getByRole('option')).toHaveText(['10', '15', '25', '50'])
    await page.getByRole('option', { name: '10', exact: true }).click()
    await expect(range).toHaveText('1–10 of 18')
  })

  test('keeps long attachment names inside the transaction dialog', async ({ page }) => {
    const longFilename =
      'consulting-agreement-with-a-very-long-client-name-and-quarterly-deliverables-2026-final-signed.pdf'
    const records = [
      {
        ...mockRecords[0]!,
        attachments: [{ ...mockRecords[0]!.attachments[0]!, filename: longFilename }],
      },
    ]

    await page.route(/\/api\/records/, async (route) => {
      await route.fulfill({ json: recordsPage(records) })
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/ledger')
    await waitForHydration(page)
    await page.getByTestId('record-row').click()

    const dialog = page.getByTestId('view-dialog')
    const row = page.getByTestId('attachment-row')
    const filename = page.getByTestId('attachment-filename')
    await expect(dialog).toBeVisible()
    const insetDifference = await dialog.evaluate(
      (el) =>
        el.querySelector('h2')!.getBoundingClientRect().left -
        el.querySelector('.record-value')!.getBoundingClientRect().left,
    )
    expect(insetDifference).toBeCloseTo(0, 0)
    await expect(filename).toHaveAttribute('title', longFilename)
    await expect(filename).toHaveCSS('text-overflow', 'ellipsis')

    const fits = async (locator: typeof dialog) =>
      locator.evaluate((element) => element.scrollWidth <= element.clientWidth)

    expect(await fits(dialog)).toBe(true)
    expect(await fits(row)).toBe(true)

    await page.getByTestId('attachment-preview-trigger').click()
    const preview = page.getByTestId('attachment-preview-sheet')
    const frame = page.getByTestId('attachment-pdf-preview')
    await expect(preview).toBeVisible()
    await expect(preview).toHaveAttribute('data-side', 'right')
    expect((await preview.boundingBox())?.width).toBeGreaterThan(700)
    await expect(frame).toHaveAttribute('src', '/api/attachments/att-1?preview=1')
    expect((await frame.boundingBox())?.width).toBeGreaterThan(650)
    await expect(preview.getByRole('link', { name: 'Download' })).toHaveAttribute(
      'href',
      '/api/attachments/att-1',
    )
    await page.keyboard.press('Escape')

    await page.setViewportSize({ width: 390, height: 844 })
    expect(await fits(dialog)).toBe(true)
    expect(await fits(row)).toBe(true)
    expect((await filename.boundingBox())!.width).toBeGreaterThan(100)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true)
  })

  test('edits record and triggers patch', async ({ page }) => {
    let patchPayload: Record<string, unknown> | null = null

    await page.route(/\/api\/records/, async (route) => {
      if (route.request().method() === 'PATCH') {
        patchPayload = route.request().postDataJSON()
        await route.fulfill({
          json: {
            ...mockRecords[0],
            amount: '200',
            gelAmount: '521.52',
          },
        })
      } else {
        await route.fulfill({ json: recordsPage(mockRecords) })
      }
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/ledger')
    await waitForHydration(page)

    await page.getByTestId('record-menu-trigger').first().click()
    await page.getByTestId('record-edit-action').click()

    await expect(page.getByTestId('edit-dialog')).toBeVisible()
    await page.getByTestId('edit-amount-input').fill('200')
    await page.getByTestId('save-edit-button').click()

    await expect(page.getByTestId('edit-dialog')).toBeHidden()
    expect(patchPayload).toMatchObject({ amount: '200' })
  })

  test('deletes record on confirmation', async ({ page }) => {
    let deleteCalled = false

    await page.route(/\/api\/records/, async (route) => {
      if (route.request().method() === 'DELETE') {
        deleteCalled = true
        await route.fulfill({ status: 204 })
      } else {
        await route.fulfill({ json: recordsPage(mockRecords) })
      }
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/ledger')
    await waitForHydration(page)

    await page.getByTestId('record-menu-trigger').first().click()
    await page.getByTestId('record-delete-action').click()

    await expect(page.getByTestId('delete-dialog')).toBeVisible()
    await page.getByTestId('confirm-delete-button').click()

    await expect(page.getByTestId('delete-dialog')).toBeHidden()
    expect(deleteCalled).toBe(true)
  })

  test('opens add record dialog from header and empty state', async ({ page }) => {
    await page.route(/\/api\/records/, async (route) => {
      await route.fulfill({ json: recordsPage([]) })
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/ledger')
    await waitForHydration(page)

    await page.getByTestId('empty-add-record-button').click()
    await expect(page.getByTestId('create-dialog')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByTestId('create-dialog')).toBeHidden()

    await page.getByTestId('add-record-button').click()
    await expect(page.getByTestId('create-dialog')).toBeVisible()
  })
})
