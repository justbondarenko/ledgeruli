import { expect, test } from '@playwright/test'

test.describe('help', () => {
  test('opens the compact declaration entry and returns to Help by keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto('/help')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help')
    const entry = page.getByRole('link', {
      name: 'How to submit a monthly declaration',
      exact: true,
    })
    await expect(entry).toBeVisible()
    const bounds = (await entry.boundingBox())!
    expect(bounds.width).toBeLessThanOrEqual(720)
    expect(bounds.height).toBeLessThanOrEqual(128)
    await entry.press('Enter')

    await expect(page).toHaveURL(/\/help\/monthly-small-business-declaration$/)
    const article = page.getByTestId('help-article')
    const title = article.getByRole('heading', { level: 1 })
    await expect(title).toHaveText('How to submit a monthly small business declaration')
    await expect(page.getByTestId('declaration-deadline')).toContainText(
      '15th of the following month',
    )
    await expect(page.getByRole('table')).toContainText('Field')
    await expect(page.getByRole('table')).toContainText('Income received by bank transfer')

    const back = article.getByRole('link', { name: 'Back to Help' })
    // Read all three positions in the same frame during the page entrance animation.
    const layout = await article.evaluate((el) => {
      const link = el.querySelector('a[href="/help"]')!.getBoundingClientRect()
      const heading = el.querySelector('h1')!.getBoundingClientRect()
      return {
        linkX: link.x,
        titleX: heading.x,
        articleX: el.getBoundingClientRect().x,
        gap: heading.top - link.bottom,
      }
    })
    expect(layout.linkX).toBe(layout.titleX)
    expect(layout.titleX).toBe(layout.articleX)
    expect(layout.gap).toBeGreaterThanOrEqual(0)
    await back.press('Enter')
    await expect(page).toHaveURL(/\/help$/)
  })

  test('marks Help active while viewing an article', async ({ page }) => {
    await page.goto('/help/monthly-small-business-declaration')

    await expect(
      page.getByTestId('app-sidebar').getByRole('link', { name: 'Help', exact: true }),
    ).toHaveAttribute('data-active', 'true')
  })
})
