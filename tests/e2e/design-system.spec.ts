import { expect, test } from '@playwright/test'

const SECTIONS = [
  'Page transitions',
  'Declaration steps',
  'Animated numbers',
  'Empty states and retries',
  'Dropdowns and menus',
  'Switches and toggles',
  'Sheets and file previews',
  'Badges, alerts and notifications',
  'Lists and pagination',
  'Banners, totals and charts',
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
  'Animated icons',
  'Loading states',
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
  await expect(page.locator('[data-sonner-toast] [data-status-icon="success"]')).toBeVisible()
})

test('previews all five status icons and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/design-system')
  const gallery = page.getByRole('region', { name: 'Animated icons' })
  await gallery.scrollIntoViewIfNeeded()
  await expect(gallery.locator('[data-status-icon][aria-hidden="true"]')).toHaveCount(5)
  const ring = gallery.locator('[data-status-icon="button"] circle')
  await expect(ring).not.toHaveCSS('animation-name', 'none')
  await gallery.getByRole('switch').click()
  await expect(ring).toHaveCSS('animation-name', 'none')
  await gallery.getByRole('switch').click()
  await gallery.getByRole('button', { name: 'Replay icons' }).click()
  const check = gallery.locator('[data-status-icon="success"] path').last()
  await expect(check).toHaveCSS('animation-iteration-count', '1')
  await expect(check).not.toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(gallery.getByText('Reduced motion is on')).toBeVisible()
  await expect.poll(() => gallery.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  await expect(check).toHaveCSS('stroke-dashoffset', '0px')
})

test.describe('loading states', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-12T10:00:00Z') })
    await page.goto('/design-system')
    await expect(page.getByRole('group', { name: 'Request examples' })).toBeVisible()
    await page.clock.pauseAt(new Date('2026-12-12T10:01:00Z'))
  })

  test('keeps action widths steady and limits menu progress to its own row', async ({ page }) => {
    const buttons = page.getByRole('region', { name: 'Buttons', exact: true })
    const ring = buttons.locator('[data-status-icon="button"]')
    const save = buttons.getByRole('button', { name: 'Save record', exact: true })
    await buttons.getByRole('button', { name: '50 ms' }).click()
    await save.click()
    await expect(save).toBeDisabled()
    await page.clock.runFor(200)
    await expect(save).toBeEnabled()
    await expect(ring).toHaveCount(0)

    await buttons.getByRole('button', { name: '1.2 s' }).click()
    for (const name of ['Save record', 'Send test', 'Delete draft', 'Remove sample attachment']) {
      const action = buttons.getByRole('button', { name, exact: true })
      const width = await action.evaluate((el) => el.offsetWidth)
      await action.click()
      await expect(action).toHaveAttribute('aria-busy', 'true')
      await page.clock.runFor(149)
      await expect(ring).toHaveCount(0)
      await page.clock.runFor(1)
      await expect(ring).toHaveCount(1)
      expect(await action.evaluate((el) => el.offsetWidth)).toBe(width)
      await page.clock.runFor(1050)
      await expect(action).toBeEnabled()
      await expect(ring).toHaveCount(0)
    }

    const menu = buttons.getByRole('button', { name: 'Actions for Website design' })
    await menu.click()
    await page.clock.runFor(200)
    await page.getByRole('menuitem', { name: 'Duplicate' }).click()
    await page.clock.runFor(200)
    await expect(menu.locator('[data-status-icon="button"]')).toHaveCount(1)
    await expect(ring).toHaveCount(1)
    await expect(buttons.getByRole('button', { name: 'Actions for Brand guidelines' })).toBeEnabled()
    await page.clock.runFor(1000)
    await expect(ring).toHaveCount(0)
  })

  test('guards immediately and cancels the loader for a fast response', async ({ page }) => {
    const region = page.getByRole('region', { name: 'Loading states' })
    const controls = region.getByRole('group', { name: 'Request examples' })
    const status = region.getByRole('status')
    const instant = controls.getByRole('button', { name: 'Instant' })
    await instant.press('Enter')
    await expect(controls).toHaveAttribute('aria-busy', 'true')
    await expect(instant).toBeDisabled()
    await expect(status).toBeEmpty()
    await page.clock.runFor(50)
    await expect(status).toHaveText('Request complete.')
    await expect(instant).toBeEnabled()
    await page.clock.runFor(150)
    await expect(status).toHaveText('Request complete.')

    await controls.getByRole('button', { name: 'Delayed' }).click()
    await page.clock.runFor(149)
    await expect(status).toBeEmpty()
    await page.clock.runFor(1)
    await expect(status).toHaveText('Loading…')
    await expect(status.locator('[data-status-icon="data"] rect').first()).not.toHaveCSS(
      'animation-name',
      'none',
    )
    await page.clock.runFor(1050)
    await expect(status).toHaveText('Request complete.')
    await expect(status.locator('[data-status-icon="success"]')).toBeVisible()
    await expect(controls).toHaveAttribute('aria-busy', 'false')
  })

  test('shows one delayed indicator in the selected context', async ({ page }) => {
    const region = page.getByRole('region', { name: 'Loading states' })
    const action = region.getByRole('button', { name: 'Delayed' })
    for (const kind of ['Button', 'Form']) {
      await region.getByRole('button', { name: kind, exact: true }).click()
      const width = await action.evaluate((el) => el.offsetWidth)
      await action.click()
      await page.clock.runFor(149)
      await expect(region.locator('[data-status-icon]')).toHaveCount(0)
      await page.clock.runFor(1)
      await expect(region.locator('[data-status-icon]')).toHaveCount(1)
      const target = kind === 'Button' ? action : region.getByRole('status')
      await expect(target.locator(`[data-status-icon="${kind.toLowerCase()}"]`)).toBeVisible()
      expect(await action.evaluate((el) => el.offsetWidth)).toBe(width)
      await page.clock.runFor(1050)
      await expect(region.locator('[data-status-icon="success"]')).toBeVisible()
    }
  })

  test('keeps failure and retry readable with reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
    const region = page.getByRole('region', { name: 'Loading states' })
    const status = region.getByRole('status')
    const retry = region.getByRole('button', { name: 'Retry' })
    await expect(retry).toBeDisabled()
    await region.getByRole('button', { name: 'Simulate failure' }).click()
    await page.clock.runFor(900)
    await expect(status).toHaveText('Request failed. Try again.')
    await expect(retry).toBeEnabled()
    await retry.press('Enter')
    await page.clock.runFor(150)
    await expect(status).toHaveText('Retrying…')
    await expect(status).toBeVisible()
    await expect(status.locator('[data-status-icon="data"] rect').first()).toHaveCSS(
      'animation-name',
      'none',
    )
    await expect(page.locator('[data-slot="skeleton"]').first()).toHaveCSS('animation-name', 'none')
    await page.keyboard.press('Enter')
    await page.clock.runFor(750)
    await expect(status).toHaveText('Request complete.')
    await expect(retry).toBeDisabled()
    await expect(retry).toBeFocused()
  })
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
  await expect(dialog.locator('[data-status-icon="danger"]')).toBeVisible()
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

test('previews menu timings across routes and restores the shared defaults', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/design-system')
  const timings = page.getByRole('button', { name: /Timings/ })
  await timings.click()
  const slider = page.getByRole('slider')
  await expect(slider).toHaveValue('150')
  await slider.press('ArrowRight')
  await expect(page.getByText('--motion-menu-duration: 160ms;')).toBeVisible()
  await page.getByLabel('Motion timing').selectOption('control')
  await slider.press('ArrowRight')
  await expect(slider).toHaveValue('170')
  await page.keyboard.press('Escape')
  const thumb = page.locator('#ds-reminders [data-slot="switch-thumb"]')
  await expect(thumb).toHaveCSS('transition-duration', '0.17s')
  await page.getByRole('button', { name: 'Currency · USD' }).click()
  await expect(page.getByRole('menu')).toHaveCSS('animation-duration', '0.16s')
  await page.getByRole('menuitemradio', { name: 'EUR' }).click()
  await expect(page.getByRole('button', { name: 'Currency · EUR' })).toBeVisible()
  await page.getByRole('link', { name: 'Ledger', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Ledger', exact: true })).toBeVisible()
  await page.getByTestId('ledger-year-trigger').click()
  await expect(page.getByRole('listbox')).toHaveCSS('animation-name', 'menu-enter')
  await expect(page.getByRole('listbox')).toHaveCSS('animation-duration', '0.16s')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await page.goBack()
  await expect(page).toHaveURL(/\/design-system$/)
  await expect(timings).toContainText('(2)')
  await timings.click()
  await page.getByRole('button', { name: 'Reset all' }).click()
  await expect(slider).toHaveValue('150')
  await expect(thumb).toHaveCSS('transition-duration', '0.16s')
  await expect(page.getByRole('button', { name: 'Copy CSS' })).toBeDisabled()
})

test('links to working sample lists and keeps edits and removals local', async ({ page }) => {
  const writes: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/') && request.method() !== 'GET') writes.push(request.url())
  })
  await page.goto('/design-system')
  await page.getByRole('button', { name: 'Components', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Lists and pagination' }).click()
  await expect(page.locator('#s-lists')).toBeInViewport()
  await expect(page.getByTestId('pagination-range')).toHaveText('1–10 of 12')
  await page.getByTestId('page-next').click()
  await expect(page.getByTestId('record-row')).toHaveCount(2)
  await page.getByTestId('record-menu-trigger').first().click()
  await page.getByTestId('record-edit-action').click()
  await page.getByLabel('Sample note', { exact: true }).fill('Sample change')
  await page.getByRole('button', { name: 'Save note' }).click()
  await page.getByTestId('search-input').fill('Sample change')
  await expect(page.getByTestId('record-row')).toHaveCount(1)
  await page.getByTestId('record-row').click()
  await expect(page.getByTestId('view-dialog')).toContainText('Sample change')
  await page.getByTestId('view-dialog').getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete sample' }).click()
  await expect(page.getByRole('heading', { name: 'No sample records' })).toBeVisible()
  await page.getByRole('button', { name: 'Restore samples' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByTestId('record-card').first()).toBeVisible()
  await expect(page.getByTestId('record-row').first()).toBeHidden()
  await page.getByRole('button', { name: 'Add sample' }).click()
  await expect(page.getByTestId('pagination-range')).toHaveText('1–10 of 13')
  expect(writes).toEqual([])
})

test('uses real switches, sheets and threshold states with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/design-system')
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await expect(page.getByRole('menu')).toHaveCSS('animation-name', 'none')
  await page.getByRole('menuitem', { name: 'Preview file' }).click()
  await expect(page.getByTestId('attachment-image-preview')).toHaveAttribute(
    'src',
    '/declaration-calendar.webp',
  )
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Bottom sheet' }).click()
  await page.getByRole('switch', { name: 'Monthly reminders' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('switch', { name: 'Sample reminders' })).not.toBeChecked()
  await page.getByRole('group', {name:'Threshold state'}).getByRole('button',{name:/warning/i}).click()
  await expect(page.getByRole('progressbar', { name: 'Sample annual turnover' })).toHaveAttribute(
    'aria-valuenow',
    '85',
  )
})
