import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { dueDateDefault, formatDate, todayIso } from '../../shared/utils/dates'

const suffix = Date.now().toString().slice(-6)
const issueDate = todayIso()
const dueDate = dueDateDefault(issueDate)

/** Creates an issuable draft straight through the API; the editor has its own spec. */
async function draft(page: Page, clientName: string) {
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
  const bankAccountId =
    accounts[0]?.id ??
    (
      await (
        await page.request.post('/api/bank-accounts', {
          data: {
            label: 'E2E Bank',
            beneficiary: 'Alex Example',
            bankName: 'Bank of Georgia',
            iban: 'GE29NB0000000101904917',
            swift: 'BAGAGE22',
          },
        })
      ).json()
    ).id

  const client = await (
    await page.request.post('/api/clients', { data: { legalName: clientName } })
  ).json()

  const invoice = await (
    await page.request.post('/api/invoices', {
      data: {
        clientId: client.id,
        bankAccountId,
        currency: 'USD',
        issueDate,
        dueDate,
        items: [
          {
            id: crypto.randomUUID(),
            title: 'Consulting',
            description: null,
            amount: '1200.50',
          },
        ],
      },
    })
  ).json()

  return invoice.id as string
}

test.describe('issuing', () => {
  test('a draft is issued, numbered and locked', async ({ page }) => {
    const id = await draft(page, `Issue Client ${suffix}`)
    await page.goto(`/invoices/${id}`)

    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('DRAFT')
    await page.getByTestId('invoice-issue').click()

    // The dialog says what will happen and shows the date worth re-reading.
    await expect(page.getByTestId('issue-dialog')).toContainText('can no longer be edited')
    await expect(page.getByTestId('issue-due-date')).toHaveText(formatDate(dueDate))
    await page.getByTestId('confirm-issue').click()

    await expect(page.getByTestId('invoice-status-badge')).toHaveText('issued')
    await expect(page.getByTestId('invoice-number')).toHaveText(/INV-\d{4}-\d{4}/)
    // The watermark is gone and editing is no longer on offer.
    await expect(page.getByTestId('invoice-status-overlay')).toHaveCount(0)
    await expect(page.getByTestId('invoice-edit')).toHaveCount(0)
    await expect(page.getByTestId('invoice-delete')).toHaveCount(0)

    // Primary lifecycle actions and document/record button group
    await expect(page.getByTestId('invoice-pay')).toBeVisible()
    await expect(page.getByTestId('invoice-void')).toHaveAttribute('data-variant', 'destructive')

    const buttonGroupButtons = await page.evaluate(() => {
      const group = document.querySelector('[role="group"][aria-label="Document actions"]')!
      return [...group.querySelectorAll('button')].map((button) => button.textContent!.trim())
    })
    expect(buttonGroupButtons).toEqual(['Download PDF', 'Duplicate'])

    // Nor through the URL: the edit route sends an issued invoice back.
    await page.goto(`/invoices/${id}/edit`)
    await expect(page).toHaveURL(`/invoices/${id}`)

    // Nor through the API.
    const patched = await page.request.patch(`/api/invoices/${id}`, {
      data: {
        clientId: crypto.randomUUID(),
        bankAccountId: crypto.randomUUID(),
        currency: 'EUR',
        issueDate,
        dueDate,
        items: [],
      },
    })
    expect(patched.status()).toBe(409)
  })

  test('an issued invoice is voided with a reason and keeps its number', async ({ page }) => {
    const id = await draft(page, `Void Client ${suffix}`)
    await page.goto(`/invoices/${id}`)
    await page.getByTestId('invoice-issue').click()
    await page.getByTestId('confirm-issue').click()
    // Wait for the assigned number: before the refresh lands the document still
    // shows the provisional one, which another run may have taken.
    await expect(page.getByTestId('invoice-status-badge')).toHaveText('issued')
    const number = await page.getByTestId('invoice-number').textContent()

    await page.getByTestId('invoice-void').click()
    await page.getByTestId('void-reason').fill('Wrong client')
    await page.getByTestId('confirm-void').click()

    await expect(page.getByTestId('invoice-status-badge')).toHaveText('void')
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('VOID')

    // Lifecycle actions (pay/void) are gone, only document/record actions remain
    await expect(page.getByTestId('invoice-void')).toHaveCount(0)
    await expect(page.getByTestId('invoice-pay')).toHaveCount(0)

    const buttonGroupButtons = await page.evaluate(() => {
      const group = document.querySelector('[role="group"][aria-label="Document actions"]')!
      return [...group.querySelectorAll('button')].map((button) => button.textContent!.trim())
    })
    expect(buttonGroupButtons).toEqual(['Download PDF', 'Duplicate'])
    await expect(page.getByTestId('invoice-void-reason')).toContainText('Wrong client')
    await expect(page.getByTestId('invoice-number')).toHaveText(number!)
  })

  test('an issued invoice is duplicated into an editable draft', async ({ page }) => {
    const id = await draft(page, `Copy Client ${suffix}`)
    await page.goto(`/invoices/${id}`)
    await page.getByTestId('invoice-issue').click()
    await page.getByTestId('confirm-issue').click()
    await expect(page.getByTestId('invoice-status-badge')).toHaveText('issued')

    await page.getByTestId('invoice-duplicate').click()

    // Straight into the copy's editor, with the work carried over and no number.
    await page.waitForURL(/\/invoices\/[0-9a-f-]{36}\/edit$/)
    expect(page.url()).not.toContain(id)
    await expect(page.getByTestId('invoice-running-total')).toHaveText('$ 1,200.50')
    await expect(page.getByTestId('invoice-number')).toContainText('INV-')
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('DRAFT')
  })

  test('the print route shows the document alone', async ({ page }) => {
    const id = await draft(page, `Print Client ${suffix}`)
    await page.goto(`/invoices/${id}/print`)

    await expect(page.getByTestId('invoice-document')).toBeVisible()
    // No shell: nothing to print but the invoice.
    await expect(page.getByTestId('app-sidebar')).toHaveCount(0)
    await expect(page.getByTestId('bottom-nav')).toHaveCount(0)
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('DRAFT')
  })
})
