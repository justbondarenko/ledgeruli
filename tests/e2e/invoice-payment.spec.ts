import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { dueDateDefault, todayIso } from '../../shared/utils/dates'

const suffix = Date.now().toString().slice(-6)
const issueDate = todayIso()
const dueDate = dueDateDefault(issueDate)

/** An issued invoice, straight through the API; issuing has its own spec. */
async function issued(page: Page, clientName: string, amount = '2000') {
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

  const draft = await (
    await page.request.post('/api/invoices', {
      data: {
        clientId: client.id,
        bankAccountId,
        currency: 'USD',
        issueDate,
        dueDate,
        items: [{ id: crypto.randomUUID(), title: 'Consulting', description: null, amount }],
      },
    })
  ).json()

  const invoice = await (await page.request.post(`/api/invoices/${draft.id}/issue`)).json()

  return invoice as { id: string; number: string }
}

test.describe('payment', () => {
  test('marking paid writes a ledger record that links back', async ({ page }) => {
    const invoice = await issued(page, `Pay Client ${suffix}`)
    await page.goto(`/invoices/${invoice.id}`)

    await page.getByTestId('invoice-pay').click()
    // Prefilled with what was invoiced, and editable because fees come off.
    await expect(page.getByTestId('pay-amount')).toHaveValue('2000')
    await expect(page.getByTestId('pay-conversion')).toContainText('will be recorded in the ledger')
    await page.getByTestId('pay-amount').fill('1985.40')
    await page.getByTestId('confirm-pay').click()

    await expect(page.getByTestId('invoice-status-badge')).toHaveText('paid')
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('PAID')
    // What landed, not what was billed.
    await expect(page.getByTestId('invoice-paid-summary')).toContainText('$ 1,985.40')

    // The ledger link opens the record the payment created.
    await page.getByTestId('invoice-record-link').click()
    await page.waitForURL(/\/ledger\?record=/)
    await expect(page.getByRole('dialog')).toContainText(`Invoice ${invoice.number}`)
    await expect(page.getByRole('dialog')).toContainText('$ 1,985.40')
    await page.keyboard.press('Escape')

    // And the record offers the way back.
    const row = page.getByTestId('record-row').filter({ hasText: `Invoice ${invoice.number}` })
    await row.getByRole('button', { name: 'Open menu' }).click()
    await page.getByTestId('record-invoice-action').click()
    await expect(page).toHaveURL(`/invoices/${invoice.id}`)
  })

  test('undoing a payment removes the record it created', async ({ page }) => {
    const invoice = await issued(page, `Unpay Client ${suffix}`, '1500')
    await page.goto(`/invoices/${invoice.id}`)
    await page.getByTestId('invoice-pay').click()
    await page.getByTestId('confirm-pay').click()
    await expect(page.getByTestId('invoice-status-badge')).toHaveText('paid')

    const paid = await page.request.get(`/api/invoices/${invoice.id}`)
    const { recordId } = await paid.json()
    const recordUrl = `/api/records/${recordId}`
    await expect(await page.request.get(recordUrl)).toBeOK()

    await page.getByTestId('invoice-unpay').click()
    await page.getByTestId('confirm-unpay').click()

    await expect(page.getByTestId('invoice-status-badge')).toHaveText('issued')
    // The number stays — issuing was not undone, only the payment.
    await expect(page.getByTestId('invoice-number')).toHaveText(invoice.number)
    expect((await page.request.get(recordUrl)).status()).toBe(404)

    await page.goto('/ledger')
    await expect(page.getByTestId('pagination').or(page.getByTestId('ledger-empty'))).toBeVisible()
    await expect(
      page.getByTestId('record-row').filter({ hasText: `Invoice ${invoice.number}` }),
    ).toHaveCount(0)
  })

  test('a paid invoice cannot be edited, voided or paid again', async ({ page }) => {
    const invoice = await issued(page, `Locked Client ${suffix}`, '900')
    await page.goto(`/invoices/${invoice.id}`)
    await page.getByTestId('invoice-pay').click()
    await page.getByTestId('confirm-pay').click()
    await expect(page.getByTestId('invoice-status-badge')).toHaveText('paid')

    await expect(page.getByTestId('invoice-edit')).toHaveCount(0)
    await expect(page.getByTestId('invoice-void')).toHaveCount(0)
    await expect(page.getByTestId('invoice-pay')).toHaveCount(0)
    // Issue is for drafts; paid → issued exists, but that is undoing a payment.
    await expect(page.getByTestId('invoice-issue')).toHaveCount(0)
    await expect(page.getByTestId('invoice-unpay')).toBeVisible()

    const again = await page.request.post(`/api/invoices/${invoice.id}/pay`, {
      data: { amountReceived: '10', currency: 'USD', date: issueDate },
    })
    expect(again.status()).toBe(409)
  })

  test('a record entered by hand has no invoice behind it', async ({ page }) => {
    await page.goto('/ledger')
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await expect(page.locator('form')).toHaveAttribute('data-hydrated', 'true')
    await page.getByTestId('record-amount').fill('750')
    await page.getByLabel('Notes').fill(`Direct transfer ${suffix}`)
    await page.getByRole('button', { name: 'Save record' }).click()
    await expect(page.getByTestId('create-dialog')).toBeHidden()

    const row = page.getByTestId('record-row').filter({ hasText: `Direct transfer ${suffix}` })
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: 'Open menu' }).click()

    await expect(page.getByTestId('record-invoice-action')).toHaveCount(0)
    await expect(page.getByTestId('record-edit-action')).toBeVisible()
  })
})

test.describe('the action bar', () => {
  test('keeps secondary actions in the phone menu', async ({ page }) => {
    const invoice = await issued(page, `Narrow Client ${suffix}`, '400')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/invoices/${invoice.id}`)

    await page.getByRole('button', { name: 'More actions' }).click()
    await expect(page.getByRole('menuitem')).toHaveText(['Download PDF', 'Duplicate'])
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
