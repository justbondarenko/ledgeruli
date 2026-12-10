import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { dueDateDefault, todayIso } from '../../shared/utils/dates'

const suffix = Date.now().toString().slice(-6)
const issueDate = todayIso()
const dueDate = dueDateDefault(issueDate)

/**
 * Per test, not per file: tests in one file run in parallel workers against the
 * same database, and a tax id shared between two of them makes a search that
 * should find one row find two.
 */
const token = () => crypto.randomUUID().slice(0, 8)

async function clientWithInvoices(page: Page, name: string) {
  const id = token()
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
    await page.request.post('/api/clients', {
      data: { legalName: name, taxId: `TAX${id}`, email: `ap+${id}@example.com` },
    })
  ).json()

  const invoice = async (amount: string) =>
    (
      await (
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
    ).id as string

  // A distinctive amount: the search runs over every invoice, and other runs
  // seed round numbers too, so a shared 2500 would not find this one's.
  const cents = String(Math.floor(Math.random() * 90) + 10)
  const issuedAmount = `2500.${cents}`

  // One issued, one left as a draft: the totals treat them differently.
  const issuedId = await invoice(issuedAmount)
  await page.request.post(`/api/invoices/${issuedId}/issue`)
  await invoice('800')

  return {
    id: client.id as string,
    taxId: `TAX${id}`,
    email: `ap+${id}@example.com`,
    issuedAmount,
  }
}

test.describe('client detail', () => {
  test('opens from the list and shows the client with their invoices', async ({ page }) => {
    const name = `Detail Client ${token()}`
    const { id: clientId, taxId } = await clientWithInvoices(page, name)

    await page.goto('/clients')
    await page.getByTestId('search-input').fill(name)
    await page.getByTestId('client-row').filter({ hasText: name }).click()

    await expect(page).toHaveURL(`/clients/${clientId}`)
    await expect(page.getByRole('heading', { name })).toBeVisible()
    await expect(page.getByText(taxId)).toBeVisible()

    await expect(page.getByTestId('client-invoice-row')).toHaveCount(2)
    await expect(page.getByTestId('client-invoice-count')).toHaveText('2')
    // Billed counts the issued one only; the draft has not been sent.
    await expect(page.getByTestId('client-billed')).toHaveText(/\$ 2,500\.\d\d/)
    await expect(page.getByTestId('client-received')).toHaveText('$ 0.00')

    await expect(page.getByTestId('client-invoice-link').first()).toHaveAttribute(
      'href',
      /\/invoices\/[0-9a-f-]{36}$/,
    )
  })

  test('starts a new invoice with the client already chosen', async ({ page }) => {
    const name = `Prefill Client ${token()}`
    const { id: clientId } = await clientWithInvoices(page, name)

    await page.goto(`/clients/${clientId}`)
    await page.getByTestId('client-new-invoice').click()

    await expect(page).toHaveURL(`/invoices/new?client=${clientId}`)
    await expect(page.getByTestId('invoice-client')).toContainText(name)
  })
})

test.describe('list filters', () => {
  test('invoices filter by number, client and amount', async ({ page }) => {
    const name = `Filter Client ${token()}`
    const { issuedAmount } = await clientWithInvoices(page, name)
    await page.goto('/invoices')

    const rows = page.getByTestId('invoice-row')
    await page.getByTestId('search-input').fill(name)
    await expect(rows).toHaveCount(2)

    // The amount as it is written on screen, not as it is stored.
    await page.getByTestId('search-input').fill(`2,${issuedAmount.slice(1)}`)
    await expect(rows.filter({ hasText: name })).toHaveCount(1)

    await page.getByTestId('search-input').fill('zzzz')
    await expect(page.getByTestId('invoices-no-matches')).toBeVisible()

    // Clearing goes back to the whole list, which is longer than the match —
    // this run's two invoices are not on page one of it, so the count is what
    // says the filter is gone. (The pager is hidden while nothing matches.)
    await page.getByTestId('search-clear').click()
    await expect
      .poll(async () => Number(await page.getByTestId('pagination').getAttribute('data-total')))
      .toBeGreaterThan(2)
  })

  test('the status filter and the search narrow together', async ({ page }) => {
    const name = `Status Client ${token()}`
    await clientWithInvoices(page, name)
    await page.goto('/invoices')

    await page.getByTestId('search-input').fill(name)
    await expect(page.getByTestId('invoice-row')).toHaveCount(2)

    await page.getByTestId('invoice-status-filter').click()
    await page.getByRole('option', { name: 'Draft' }).click()
    await expect(page.getByTestId('invoice-row')).toHaveCount(1)
    await expect(page.getByTestId('invoice-row')).toContainText('$ 800.00')
  })

  test('clients filter by name, tax id and email', async ({ page }) => {
    const name = `Searchable Client ${token()}`
    const { taxId, email } = await clientWithInvoices(page, name)
    await page.goto('/clients')

    const rows = page.getByTestId('client-row')
    await page.getByTestId('search-input').fill(taxId)
    await expect(rows).toHaveCount(1)
    await expect(rows).toContainText(name)

    await page.getByTestId('search-input').fill(email)
    await expect(rows).toHaveCount(1)

    await page.getByTestId('search-input').fill('zzzz')
    await expect(page.getByTestId('clients-no-matches')).toBeVisible()
  })
})

test.describe('client detail on a phone', () => {
  test('fits the screen and lists invoices as cards', async ({ page }) => {
    const name = `Mobile Client ${token()}`
    const { id: clientId } = await clientWithInvoices(page, name)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/clients/${clientId}`)

    // The invoice table's natural width used to push the whole grid column —
    // and the details card with it — off the side of the screen.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)

    await expect(page.getByTestId('client-invoice-card')).toHaveCount(2)
    await expect(page.getByTestId('client-invoice-row').first()).toBeHidden()
    await expect(page.getByTestId('client-billed')).toBeVisible()

    await page.getByTestId('client-invoice-card').first().click()
    await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]{36}$/)
  })
})
