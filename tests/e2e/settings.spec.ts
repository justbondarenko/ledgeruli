import { expect, test, type Page } from '@playwright/test'

async function chooseAppearance(page: Page, name: 'Light' | 'Dark' | 'System') {
  await page
    .getByRole('group', { name: 'Appearance' })
    .getByRole('button', { name, exact: true })
    .click()
}

test('animates the page colors, appearance indicator and sidebar when switching', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.getByRole('group', { name: 'Appearance' })).toBeVisible()
  const transitions = await page.evaluateHandle(() => {
    const seen = new Set<string>()
    document.addEventListener('transitionrun', ({ target, pseudoElement, propertyName }) => {
      if (target instanceof HTMLElement && target.dataset.slot) {
        seen.add(`${target.dataset.slot}${pseudoElement} ${propertyName}`)
      }
    })
    return seen
  })
  const observed = () => transitions.evaluate((seen) => [...seen])

  await chooseAppearance(page, 'Dark')
  await expect
    .poll(observed)
    .toEqual(
      expect.arrayContaining(['sidebar-inset background-color', 'toggle-group::before transform']),
    )

  await page.getByTestId('sidebar-trigger').click()
  await expect
    .poll(observed)
    .toEqual(expect.arrayContaining(['sidebar-gap width', 'sidebar-container width']))
})

test('keeps a saved dark preference when opening an old settings bookmark', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gil-design-system', 'claude')
    localStorage.setItem('gil-theme', 'dark')
  })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/settings')
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 17, 19)')
  await expect(page.locator('html')).not.toHaveAttribute('data-theme')
  await expect(
    page.locator('.workspace-bar').getByRole('group', { name: 'Appearance' }),
  ).toHaveCount(0)
  const footer = page.getByTestId('app-sidebar').locator('[data-slot="sidebar-footer"]')
  const group = footer.getByRole('group', { name: 'Appearance' })
  await expect(group.getByRole('button')).toHaveCount(3)
  await expect(group.getByRole('button', { name: 'Dark', pressed: true })).toBeVisible()
  await chooseAppearance(page, 'Dark')
  await expect(group.getByRole('button', { pressed: true })).toHaveCount(1)
  await expect(group.getByRole('button', { name: 'Dark', pressed: true })).toBeVisible()
})

test('follows the device until overridden and remembers the choice across reloads and tabs', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await chooseAppearance(page, 'Light')
  await page.reload()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  const phone = await context.newPage()
  await phone.setViewportSize({ width: 390, height: 844 })
  await phone.emulateMedia({ colorScheme: 'dark' })
  await phone.goto('/ledger')
  await expect(phone.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(phone.getByRole('group', { name: 'Appearance' })).toBeHidden()
  await phone.getByTestId('bottom-nav-more').click()
  const drawer = phone.getByRole('dialog', { name: 'More' })
  await expect(drawer.getByRole('group', { name: 'Appearance' })).toBeVisible()
  await chooseAppearance(phone, 'Dark')
  await expect(drawer).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await phone.emulateMedia({ colorScheme: 'light' })
  await expect(phone.locator('html')).toHaveCSS('color-scheme', 'dark')
  await chooseAppearance(phone, 'System')
  await expect(phone.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await phone.close()
})

test('uses dark overlays, menus and notifications and prints the invoice on white', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/design-system')
  await page.getByTestId('dialog-trigger').click()
  await expect(page.getByRole('dialog')).toHaveCSS('background-color', 'rgb(35, 37, 41)')
  await expect(page.locator('[data-slot="dialog-footer"]')).toHaveCSS(
    'background-color',
    'rgb(39, 41, 46)',
  )
  await page.keyboard.press('Escape')
  await page.getByTestId('popover-trigger').click()
  await expect(page.locator('[data-slot="popover-content"]')).toHaveCSS(
    'background-color',
    'rgb(35, 37, 41)',
  )
  await page.keyboard.press('Escape')
  await page.getByTestId('toast-trigger').click()
  await expect(page.locator('[data-sonner-toast]')).toHaveCSS('background-color', 'rgb(35, 37, 41)')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByTestId('bottom-nav-more').click()
  await expect(page.getByRole('dialog')).toHaveCSS('background-color', 'rgb(35, 37, 41)')

  await page.goto('/invoices/template')
  const paper = page.getByTestId('invoice-document')
  await expect(paper).toHaveCSS('color-scheme', 'light')
  await expect(paper).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(paper).toHaveCSS('color', 'rgb(25, 28, 31)')
})

test('applies a saved dark appearance before the application bundle loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.addInitScript(() => localStorage.setItem('gil-theme', 'dark'))
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'script' ? route.abort() : route.continue(),
  )
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
})
