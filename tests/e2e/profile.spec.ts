import { expect, test } from '@playwright/test'

const suffix = Date.now().toString().slice(-6)

test.describe('profile', () => {
  test('business details persist across a reload', async ({ page }) => {
    await page.goto('/profile')

    await page.getByTestId('profile-legalName').fill(`Alex Example IE ${suffix}`)
    await page.getByTestId('profile-taxId').fill('123456789')
    await page.getByTestId('profile-addressLine1').fill('12 Rustaveli Avenue')
    await page.getByTestId('profile-city').fill('Tbilisi')
    await page.getByTestId('profile-country').fill('Georgia')
    await page.getByTestId('profile-save').click()

    await expect(page.getByText('Business details saved.')).toBeVisible()

    await page.reload()
    await expect(page.getByTestId('profile-legalName')).toHaveValue(
      `Alex Example IE ${suffix}`,
    )
  })

  test('the tax id is required', async ({ page }) => {
    await page.goto('/profile')

    await page.getByTestId('profile-taxId').fill('')
    await page.getByTestId('profile-save').click()

    await expect(page.getByText('Tax ID is required.')).toBeVisible()
  })

  test('a bank account can be added, made default and deleted', async ({ page }) => {
    await page.goto('/profile')

    const label = `E2E Bank ${suffix}`
    await page.getByTestId('add-bank-account').click()
    await page.getByTestId('bank-label').fill(label)
    await page.getByTestId('bank-beneficiary').fill('Alex Example')
    await page.getByTestId('bank-bankName').fill('Test Bank')
    // Entered the way a bank prints it; stored compacted and upper-cased.
    await page.getByTestId('bank-iban').fill('ge64 tb77 7777 7777 7777 77')
    await page.getByTestId('bank-swift').fill('tstbge22')
    await page.getByTestId('bank-account-save').click()

    const row = page.getByTestId('bank-account-row').filter({ hasText: label })
    await expect(row).toBeVisible()
    await expect(row).toContainText('GE64TB7777777777777777')

    await row.getByRole('button', { name: `Actions for ${label}` }).click()
    await page.getByRole('menuitem', { name: 'Make default' }).click()
    await expect(row.getByTestId('default-badge')).toBeVisible()

    await row.getByRole('button', { name: `Actions for ${label}` }).click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByTestId('confirm-delete-bank-account').click()
    await expect(row).toHaveCount(0)
  })
})

test.describe('invoice template', () => {
  test('renders the document in every status without console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))

    await page.goto('/invoices/template')

    const document = page.getByTestId('invoice-document')
    await expect(document).toBeVisible()
    await expect(page.getByTestId('invoice-total')).toHaveText('$ 7,400.00')

    await page.getByTestId('template-status-draft').click()
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('DRAFT')

    await page.getByTestId('template-status-issued').click()
    await expect(page.getByTestId('invoice-status-overlay')).toHaveCount(0)
    await expect(page.getByTestId('invoice-number')).toHaveText('INV-2026-0007')

    await page.getByTestId('template-status-paid').click()
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('PAID')

    await page.getByTestId('template-status-void').click()
    await expect(page.getByTestId('invoice-status-overlay')).toHaveText('VOID')

    expect(errors).toEqual([])
  })

  test('hides the app chrome when printing', async ({ page }) => {
    await page.goto('/invoices/template')
    await page.emulateMedia({ media: 'print' })

    await expect(page.getByTestId('app-sidebar')).toBeHidden()
    await expect(page.getByTestId('invoice-document')).toBeVisible()
    await expect(page.getByTestId('invoice-total')).toHaveCSS('text-align', 'right')

    const layout = await page.evaluate(() => {
      const document_ = window.document
      const doc = document_.querySelector('.invoice-doc')!
      return {
        padding: getComputedStyle(doc).paddingTop,
        // The element that holds the sidebar's width open, not the panel itself.
        sidebarGap: getComputedStyle(document_.querySelector('[data-slot="sidebar"]')!).display,
        // The page area itself: wider viewports still centre the document, so
        // what matters is that nothing offsets the page it sits on.
        mainLeft: document_.querySelector('main')!.getBoundingClientRect().left,
        mainBackground: getComputedStyle(document_.querySelector('main')!).backgroundColor,
      }
    })

    // 16mm at 96dpi. The margin is the document's padding because a print dialog
    // set to "Margins: None" ignores @page margins and prints to the edge.
    expect(Number.parseFloat(layout.padding)).toBeCloseTo(60.47, 1)
    // Nothing reserves room for the sidebar, so the page is not shifted across.
    expect(layout.sidebarGap).toBe('none')
    expect(layout.mainLeft).toBe(0)
    // Paper is white, whatever the app's surfaces are.
    expect(layout.mainBackground).toBe('rgb(255, 255, 255)')
  })
})
