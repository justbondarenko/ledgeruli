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

test('keeps a saved dark preference when opening an old profile bookmark', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gil-design-system', 'claude')
    localStorage.setItem('gil-theme', 'dark')
  })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page).toHaveTitle('Settings - Ledgeruli')
  await expect(page.getByRole('tab', { name: 'Profile', selected: true })).toBeVisible()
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

test('accepts new and replacement Telegram tokens without displaying the saved value', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const clipboardValues = [null, '12345:first-token', '12345', ' 12345:replacement-token ']
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async readText() {
          const value = clipboardValues.shift()
          if (value === null) throw new DOMException('Clipboard access denied', 'NotAllowedError')
          return value ?? ''
        },
      },
    })
  })
  let connection: { hasBotToken: boolean; chatId: string | null } = {
    hasBotToken: false,
    chatId: null,
  }
  const submitted: unknown[] = []
  await page.route('**/api/notifications/telegram', (route) => {
    if (route.request().method() === 'PUT') {
      const request = route.request().postDataJSON()
      submitted.push(request)
      connection = { hasBotToken: true, chatId: request.chatId }
    }
    return route.fulfill({ json: connection })
  })
  await page.goto('/settings')
  await page
    .locator('header[data-slot="page-header"]')
    .getByRole('tab', { name: 'Notifications' })
    .click()

  const botToken = page.getByLabel('Bot token', { exact: true })
  const chatId = page.getByLabel('Chat ID', { exact: true })
  const tokenStatus = page.locator('#notification-bot-token-status')
  await expect(tokenStatus).toHaveText('No token saved')
  await expect(botToken).toHaveAttribute('type', 'text')
  await expect(botToken).toHaveAttribute('autocomplete', 'off')
  await expect(botToken).toHaveValue('')
  await expect(botToken).not.toHaveAttribute('placeholder', '••••••')
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /(?:show|hide) bot token/i })).toHaveCount(0)

  const pasteBotToken = page.getByRole('button', { name: 'Paste bot token' })
  const pasteChatId = page.getByRole('button', { name: 'Paste chat ID' })
  await pasteBotToken.click()
  await expect(
    page.getByText('Clipboard access is unavailable. Paste directly into the field.'),
  ).toBeVisible()
  await expect(botToken).toBeFocused()

  await pasteBotToken.click()
  await expect(botToken).toHaveValue('12345:first-token')
  await pasteChatId.click()
  await expect(chatId).toHaveValue('12345')
  expect(submitted).toHaveLength(0)
  await page.getByRole('button', { name: 'Save connection' }).click()
  await expect(tokenStatus).toHaveText('Token saved')
  await expect(botToken).toHaveValue('')
  await expect(botToken).toHaveAttribute('placeholder', '••••••')
  await expect(chatId).toHaveValue('')
  await expect(chatId).toHaveAttribute('placeholder', '••••••')
  await expect(page.getByRole('button', { name: 'Disconnect' })).toHaveAttribute(
    'data-variant',
    'destructive',
  )

  await page.getByRole('button', { name: 'Show chat ID' }).click()
  await expect(chatId).toHaveValue('12345')
  await page.getByRole('button', { name: 'Hide chat ID' }).click()
  await expect(chatId).toHaveValue('')

  await pasteBotToken.click()
  await expect(botToken).toHaveValue('12345:replacement-token')
  expect(submitted).toHaveLength(1)
  await page.getByRole('button', { name: 'Save connection' }).click()
  await expect(botToken).toHaveValue('')
  expect(submitted).toEqual([
    { botToken: '12345:first-token', chatId: '12345' },
    { botToken: '12345:replacement-token', chatId: '12345' },
  ])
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
