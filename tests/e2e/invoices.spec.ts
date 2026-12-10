import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const suffix = Date.now().toString().slice(-6)
const clientName = `E2E Invoice Client ${suffix}`

/** Invoicing needs a profile, a bank account and a client before it will open. */
async function seed(page: Page) {
  await page.request.put('/api/profile', {
    data: {
      legalName: `Alex Example IE ${suffix}`,
      addressLine1: '12 Rustaveli Avenue',
      city: 'Tbilisi',
      country: 'Georgia',
      taxId: '123456789',
    },
  })

  const accounts = await (await page.request.get('/api/bank-accounts')).json()
  if (accounts.length === 0) {
    await page.request.post('/api/bank-accounts', {
      data: {
        label: 'E2E Bank',
        beneficiary: 'Alex Example',
        bankName: 'Bank of Georgia',
        iban: 'GE29NB0000000101904917',
        swift: 'BAGAGE22',
      },
    })
  }

  const client = await (
    await page.request.post('/api/clients', { data: { legalName: clientName, city: 'Berlin' } })
  ).json()

  return client.id as string
}

test.describe('invoices', () => {
  test('a draft is written, listed, reopened, edited and deleted', async ({ page }) => {
    const clientId = await seed(page)
    // The picker holds one page of clients, and this run's is rarely among the
    // first alphabetically, so the editor is opened on it the way the client
    // page links to it.
    await page.goto(`/invoices/new?client=${clientId}`)
    await expect(page.getByTestId('invoice-client')).toContainText(clientName)

    await page.getByTestId('item-title-0').fill('Platform engineering')
    await page.getByTestId('item-amount-0').fill('6000')
    await page.getByTestId('invoice-add-item').click()
    await page.getByTestId('item-title-1').fill('Migration workshop')
    await page.getByTestId('item-amount-1').fill('1400.55')

    // The preview and the running total agree before anything is saved.
    await expect(page.getByTestId('invoice-running-total')).toHaveText('$ 7,400.55')
    await expect(page.getByTestId('invoice-total')).toHaveText('$ 7,400.55')
    await expect(page.getByTestId('invoice-number')).toHaveText(/INV-\d{4}-\d{4}/)

    await page.getByTestId('invoice-save').click()
    await page.waitForURL(/\/invoices\/[0-9a-f-]{36}$/)

    const detailUrl = page.url()
    await expect(page.getByTestId('invoice-total')).toHaveText('$ 7,400.55')
    await expect(page.getByTestId('invoice-status-badge')).toHaveText('draft')
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('DRAFT')

    await page.goto('/invoices')
    // Paginated: narrow to this run's invoice before looking for its row.
    await page.getByTestId('search-input').fill(clientName)
    const row = page.getByTestId('invoice-row').filter({ hasText: clientName })
    await expect(row).toContainText('$ 7,400.55')
    await expect(row.getByTestId('invoice-status-badge')).toHaveText('draft')

    await page.goto(`${detailUrl}/edit`)
    await page.getByTestId('item-amount-1').fill('1000')
    await expect(page.getByTestId('invoice-running-total')).toHaveText('$ 7,000.00')
    await page.getByTestId('invoice-save').click()
    await page.waitForURL(detailUrl)
    await expect(page.getByTestId('invoice-total')).toHaveText('$ 7,000.00')

    await page.getByTestId('invoice-delete').click()
    await page.getByTestId('confirm-delete-invoice').click()
    await page.waitForURL('**/invoices')
    await page.getByTestId('search-input').fill(clientName)
    await expect(page.getByTestId('invoice-row').filter({ hasText: clientName })).toHaveCount(0)
  })

  test('an item needs a title', async ({ page }) => {
    await seed(page)
    await page.goto('/invoices/new')

    await page.getByTestId('item-amount-0').fill('500')
    await page.getByTestId('invoice-save').click()
    await expect(page.getByText('Every item needs a title.')).toBeVisible()
    await expect(page).toHaveURL(/\/invoices\/new$/)
  })

  test('the due date calendar cannot reach back past the issue date', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'))
    await seed(page)
    await page.goto('/invoices/new')
    await page.getByTestId('invoice-due-date').click()

    // A ten-day payment term crosses into December. Check the full issue date.
    const calendar = page.locator('[data-slot="calendar"]')
    await calendar.locator('[data-slot="calendar-prev-button"]').click()
    await expect(calendar.getByRole('button', { name: /November 24, 2026/ })).toBeDisabled()
    await expect(calendar.getByRole('button', { name: /November 25, 2026/ })).toBeEnabled()
    // The picker is the guard in the UI; the schema still refuses it server-side.
  })

  test('the editor puts the preview behind a tab on a phone', async ({ page }) => {
    await seed(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/invoices/new')

    await expect(page.getByTestId('invoice-preview')).toBeHidden()
    await page.getByTestId('editor-tab-preview').click()
    await expect(page.getByTestId('invoice-preview')).toBeVisible()
    await expect(page.getByTestId('invoice-form')).toBeHidden()
  })
})
