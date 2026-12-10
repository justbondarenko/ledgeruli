import { expect, test } from '@playwright/test'

const SECTIONS = [
  'Colours',
  'Typography',
  'Spacing and radii',
  'Buttons',
  'Form controls',
  'Overlays',
  'Calendar',
  'Tabs',
  'Cards',
  'Table',
  'Skeleton',
  'Motion',
]

test('every section renders without console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))

  await page.goto('/design-system')
  await expect(page.getByTestId('design-system')).toBeVisible()

  for (const name of SECTIONS) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  }

  expect(errors).toEqual([])
})

test.describe('viewports', () => {
  test('renders at mobile width without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/design-system')
    await expect(page.getByTestId('design-system')).toBeVisible()

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('renders at desktop width', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/design-system')
    await expect(page.getByTestId('design-system')).toBeVisible()
  })
})

test('interactive components are keyboard reachable and show focus', async ({ page }) => {
  await page.goto('/design-system')

  const dialogTrigger = page.getByTestId('dialog-trigger')
  await dialogTrigger.focus()
  await expect(dialogTrigger).toBeFocused()

  await expect(dialogTrigger).toHaveCSS('border-radius', '9999px')
  await expect(page.getByLabel('Amount', { exact: true })).toHaveCSS('border-radius', '12px')
  await expect(page.locator('[data-slot="card"]').first()).toHaveCSS('border-radius', '20px')
  const outline = await dialogTrigger.evaluate((el) => getComputedStyle(el).outlineStyle)
  expect(outline).toBe('solid')

  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCSS('border-radius', '24px')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('toast feedback stays in view while the gallery is scrolled', async ({ page }) => {
  await page.goto('/design-system')
  await page.getByTestId('toast-trigger').click()
  await expect(page.locator('[data-sonner-toast]')).toBeInViewport()
})

test('keeps a closing dialog on screen through its exit and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/design-system')
  const trigger = page.getByTestId('dialog-trigger')
  const dialog = page.locator('[data-slot="dialog-content"]')
  await trigger.click()
  await expect(dialog).toBeVisible()
  await expect(dialog).not.toHaveCSS('animation-name', 'none')

  // Hold the exit frame so the check doesn't depend on the speed of the browser.
  const pause = await page.addStyleTag({
    content: '[data-slot="dialog-content"][data-state="closed"] { animation-play-state: paused; }',
  })
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveAttribute('data-state', 'closed')
  await pause.evaluate((style) => style.remove())
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await trigger.click()
  await expect(dialog).toHaveCSS('animation-name', 'none')
})
