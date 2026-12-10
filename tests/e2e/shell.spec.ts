import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route(/\/api\/records/, async (route) => {
    await route.fulfill({
      json: {
        items: [],
        total: 0,
        page: 1,
        perPage: 15,
        totals: { totalUsd: '0', totalEur: '0', totalGel: '0', hasEur: false },
      },
    })
  })
  await page.route('**/api/filings', async (route) => {
    await route.fulfill({ json: [] })
  })
  await page.route(/\/api\/analytics/, async (route) => {
    await route.fulfill({
      json: {
        asOfDate: '2026-11-25',
        selectedYear: 2026,
        availableYears: [2026],
        thresholds: {
          sbs500k: {
            usedGel: '0',
            limitGel: '500000',
            remainingGel: '500000',
            percentUsed: '0',
            severity: 'normal',
            windowStart: '2026-01-01',
            windowEnd: '2026-12-31',
          },
          vat100k: {
            usedGel: '0',
            limitGel: '100000',
            remainingGel: '100000',
            percentUsed: '0',
            severity: 'normal',
            windowStart: '2025-12-01',
            windowEnd: '2026-11-25',
          },
        },
        taxReserve: {
          totalReserveGel: '0',
          unfiledClosedGel: '0',
          accruingCurrentMonthGel: '0',
          items: [],
        },
        yearSummary: {
          year: 2026,
          transactionCount: 0,
          totalGel: '0',
          taxGel: '0',
          totalUsd: '0',
          totalEur: '0',
          hasEur: false,
          months: [],
        },
        rolling12m: {
          transactionCount: 0,
          totalGel: '0',
          taxGel: '0',
          totalUsd: '0',
          totalEur: '0',
          hasEur: false,
          months: [],
          fx: { usd: null, eur: null },
        },
      },
    })
  })
})

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('scopes the mesh to the overview banner and respects reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const mesh = page.locator('.overview-hero .overview-mesh')
    await expect(mesh).toHaveCSS('animation-name', /^overview-mesh-travel/)
    await expect(mesh).toHaveCSS('animation-duration', '12s')
    await expect(page.locator('main')).toHaveCSS('background-image', 'none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(mesh).toHaveCSS('animation-name', 'none')
    await expect(mesh).toHaveCSS('background-image', /radial-gradient/)
    await page.getByRole('link', { name: 'Ledger', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ledger')
    await expect(page.locator('.overview-mesh')).toHaveCount(0)
  })

  test('uses fixed horizontal toolbar insets on a wide screen', async ({ page }) => {
    await page.setViewportSize({ width: 1799, height: 900 })
    await page.goto('/')
    const toolbar = page.locator('.workspace-bar')
    await expect(toolbar).toHaveCSS('height', '64px')
    await expect(toolbar).toHaveCSS('padding-inline-start', '16px')
    await expect(toolbar).toHaveCSS('padding-inline-end', '16px')
  })

  test('navigates from the sidebar, and no bottom bar is shown', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('app-sidebar')).toBeVisible()
    await expect(page.getByTestId('bottom-nav')).toBeHidden()
    await expect(page.getByTestId('filing-headline')).toBeVisible()
    await expect(page).toHaveTitle('Home - Ledgeruli')

    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(breadcrumb).toHaveText('Home')
    await expect(breadcrumb.getByRole('link')).toHaveCount(0)
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Home')
    const sidebar = page.getByTestId('app-sidebar')
    await expect(sidebar.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await sidebar.getByRole('link', { name: 'Ledger', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ledger')
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Ledger')
    const home = breadcrumb.getByRole('link', { name: 'Home', exact: true })
    await expect(home).toHaveAttribute('href', '/')
    await home.click()
    await expect(page.getByTestId('filing-headline')).toBeVisible()
  })

  test('returns Home from a missing page', async ({ page }) => {
    await page.goto('/missing-page')
    await page.getByRole('button', { name: 'Back to Home' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page).toHaveTitle('Home - Ledgeruli')
  })

  test('centers the icons and click targets when the desktop sidebar collapses', async ({
    page,
  }) => {
    await page.goto('/')
    const shell = page.locator('[data-slot="sidebar"][data-collapsible]')
    const trigger = page.getByTestId('sidebar-trigger')
    await expect(shell).toHaveAttribute('data-state', 'expanded')
    await trigger.click()
    await expect(shell).toHaveAttribute('data-state', 'collapsed')
    const rail = shell.locator('[data-slot="sidebar-container"]')
    await expect(rail).toHaveCSS('width', '68px')
    await expect(rail.locator('[data-slot="sidebar-header"]')).toHaveCSS('padding-top', '26px')
    await expect(rail.locator('[data-slot="sidebar-header"]')).toHaveCSS('padding-bottom', '32px')
    const misaligned = await rail.evaluate((element) => {
      const center = (el: Element) => {
        const { left, width } = el.getBoundingClientRect()
        return left + width / 2
      }
      return [...element.querySelectorAll('a, button')]
        .filter((control) => {
          const icon = control.querySelector('img, svg')!
          return [control, icon].some((el) => Math.abs(center(el) - center(element)) > 0.5)
        })
        .map((control) => control.getAttribute('aria-label'))
    })
    expect(misaligned).toEqual([])
    const appearance = rail.getByRole('group', { name: 'Appearance' })
    await expect(appearance).toHaveCSS('flex-direction', 'column')
    await appearance.getByRole('button', { name: 'System', pressed: true }).press('ArrowDown')
    const light = appearance.getByRole('button', { name: 'Light' })
    await expect(light).toBeFocused()
    await light.press('Space')
    await expect(light).toHaveAttribute('aria-pressed', 'true')
    await trigger.click()
    await expect(shell).toHaveAttribute('data-state', 'expanded')
    await expect(appearance).toHaveCSS('flex-direction', 'row')
    const expandedOffset = await rail.evaluate((element) => {
      const center = (el: Element) => {
        const { left, width } = el.getBoundingClientRect()
        return left + width / 2
      }
      const group = element.querySelector('[role="group"][aria-label="Appearance"]')!
      return Math.abs(center(group) - center(element))
    })
    expect(expandedOffset).toBeLessThanOrEqual(0.5)
  })
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('keeps all overview amounts the same size when only USD is present', async ({ page }) => {
    await page.goto('/')
    const totals = page.getByTestId('overview-grid')
    for (const selector of ['dt', 'dd .tabular-nums']) {
      const items = totals.locator(selector)
      await expect(items).toHaveCount(3)
      const sizes = await items.evaluateAll((nodes) =>
        nodes.map((node) => getComputedStyle(node).fontSize),
      )
      expect(new Set(sizes).size).toBe(1)
    }
    const turnoverColor = await totals
      .getByTestId('tile-gel')
      .locator('dd')
      .evaluate((el) => getComputedStyle(el.querySelector('.tabular-nums')!).color)
    await expect(totals.getByTestId('tile-tax').locator('.tabular-nums')).toHaveCSS(
      'color',
      turnoverColor,
    )
  })

  test('distinguishes an overdue return from the next deadline in the tax calendar', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-11-22T08:00:00Z'))
    await page.goto('/')
    await expect(page.getByTestId('filing-headline')).toHaveText('7 days overdue')
    await expect(page.getByTestId('view-in-ledger').locator('svg')).toHaveCount(0)
    const trigger = page.getByRole('button', { name: 'Tax calendar, 22 Nov 2026 in Tbilisi' })
    await trigger.press('Enter')
    const calendar = page.getByRole('dialog', { name: 'Tax calendar' })
    await expect(calendar.getByText('November 2026', { exact: true })).toBeVisible()
    await expect(calendar.getByText('15 Dec 2026', { exact: true })).toBeVisible()
    await expect(calendar.getByText(/October 2026 is overdue/)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(calendar).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('navigates from the bottom bar, and no sidebar is shown', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('bottom-nav')).toBeVisible()
    await expect(page.getByTestId('app-sidebar')).toBeHidden()

    const bar = page.getByTestId('bottom-nav')
    await expect(bar.locator(':scope > ul > li')).toHaveText([
      'Home',
      'Ledger',
      'Invoices',
      'Declare',
      'More',
    ])

    await bar.getByRole('link', { name: 'Ledger' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ledger')

    await bar.getByRole('link', { name: 'Home' }).click()
    await expect(page.getByTestId('filing-headline')).toBeVisible()

    await bar.getByRole('link', { name: 'Declare' }).click()
    await expect(
      page.getByRole('heading', { name: 'Filed declarations', exact: true }),
    ).toBeVisible()
    await expect(page.locator('.hero-art')).toHaveAttribute('src', '/declaration-calculator.webp')

    await bar.getByTestId('bottom-nav-more').click()
    const drawer = page.getByRole('dialog', { name: 'More' })
    await expect(drawer.getByRole('link')).toHaveText(['Clients', 'Analytics', 'Help', 'Settings'])
    await drawer.getByRole('link', { name: 'Help' }).click()
    await expect(drawer).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help')
  })

  test('bottom bar marks the active route and sits above page content', async ({ page }) => {
    await page.goto('/ledger')
    const active = page.getByTestId('bottom-nav').getByRole('link', { name: 'Ledger' })
    await expect(active).toHaveAttribute('aria-current', 'page')

    // Wait for the list to settle: the page shows skeletons until it arrives,
    // and a skeleton has no paragraphs to measure.
    await expect(page.getByTestId('ledger-empty')).toBeVisible()

    // Page content must not end up underneath the fixed bar.
    const barTop = (await page.getByTestId('bottom-nav').boundingBox())!.y
    const contentBottom = (await page.locator('main p').last().boundingBox())!
    expect(contentBottom.y + contentBottom.height).toBeLessThanOrEqual(barTop + 1)
  })

  test('More marks secondary routes active', async ({ page }) => {
    await page.goto('/help')

    const more = page.getByTestId('bottom-nav-more')
    await expect(more).toHaveAttribute('aria-current', 'page')
    await more.click()
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Help' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('Declare stays active in the assistant flow', async ({ page }) => {
    await page.goto('/declaration-assistant')

    await expect(
      page.getByTestId('bottom-nav').getByRole('link', { name: 'Declare' }),
    ).toHaveAttribute('aria-current', 'page')
  })
})
