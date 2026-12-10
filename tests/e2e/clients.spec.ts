import { expect, test } from '@playwright/test'


test.describe('clients', () => {
  test('a client is created, edited, archived, restored and deleted', async ({ page }) => {
    const token = `${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`
    const name = `E2E Client ${token}`
    await page.goto('/clients')

    await page.getByTestId('add-client').click()
    await page.getByTestId('client-legalName').fill(name)
    await page.getByTestId('client-taxId').fill('DE999888777')
    await page.getByTestId('client-city').fill('Berlin')
    await page.getByTestId('client-save').click()
    await expect(page.getByTestId('client-dialog')).toHaveCount(0)

    // Paginated: find this run's client rather than hoping it is on page one.
    const searchResponse = page.waitForResponse(
      (res) => res.url().includes('/api/clients') && res.request().method() === 'GET',
    )
    await page.getByTestId('search-input').fill(name)
    await searchResponse
    const row = page.getByTestId('client-row').filter({ hasText: name })
    await expect(row).toContainText('DE999888777')
    await expect(row).toContainText('Berlin')

    // Editing sends the whole form, so a cleared field really empties.
    await row.getByRole('button', { name: `Actions for ${name}` }).click()
    await page.getByRole('menuitem', { name: 'Edit' }).click()
    await page.getByTestId('client-taxId').fill('')
    await page.getByTestId('client-city').fill('Hamburg')
    await page.getByTestId('client-save').click()
    await expect(page.getByTestId('client-dialog')).toHaveCount(0)

    await expect(row).toContainText('Hamburg')
    await expect(row).not.toContainText('DE999888777')

    await row.getByRole('button', { name: `Actions for ${name}` }).click()
    await page.getByRole('menuitem', { name: 'Archive' }).click()
    await expect(row).toHaveCount(0)

    // A switch, not a button: it reads as the state it is in.
    const archivedToggle = page.getByTestId('toggle-archived')
    await expect(archivedToggle).toHaveRole('switch')
    await expect(archivedToggle).toHaveAttribute('aria-checked', 'false')
    await archivedToggle.click()
    await expect(archivedToggle).toHaveAttribute('aria-checked', 'true')
    await expect(row.getByTestId('archived-badge')).toBeVisible()

    await row.getByRole('button', { name: `Actions for ${name}` }).click()
    await page.getByRole('menuitem', { name: 'Restore' }).click()
    await expect(row.getByTestId('archived-badge')).toHaveCount(0)

    await row.getByRole('button', { name: `Actions for ${name}` }).click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByTestId('confirm-delete-client').click()
    await expect(row).toHaveCount(0)
  })

  test('a client needs a legal name', async ({ page }) => {
    await page.goto('/clients')

    await page.getByTestId('add-client').click()
    await page.getByTestId('client-city').fill('Tbilisi')
    await page.getByTestId('client-save').click()

    await expect(page.getByText('Legal name is required.')).toBeVisible()
    await expect(page.getByTestId('client-dialog')).toBeVisible()
  })
})
