import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#app'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DeclarationBanner from '~/components/DeclarationBanner.vue'

let filed: Array<{ period: string; filedAt: string }> = []
enableAutoUnmount(afterEach)

registerEndpoint('/api/filings', () => filed)
registerEndpoint('/api/reports/2026-09', () => ({
  month: '2026-09',
  transactionCount: 1,
  totalUsd: '4000',
  totalEur: null,
  totalGel: '10451.2',
  taxDueGel: '104.512',
  hasEur: false,
}))

/** Freeze the browser clock; the banner reads it on every render. */
function freeze(iso: string) {
  vi.setSystemTime(new Date(iso))
}

beforeEach(() => {
  filed = []
  // useFetch keeps one shared entry per key for the app's lifetime, so each
  // test has to drop it to see its own fixture.
  clearNuxtData()
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('DeclarationBanner', () => {
  it('shows the calendar without filing actions before the first period closes', async () => {
    freeze('2026-09-19T09:00:00+04:00')
    const banner = await mountSuspended(DeclarationBanner)
    expect(banner.get('[data-testid="declaration-banner"]').text()).toContain('September 2026')
    expect(banner.find('[data-testid="declaration-prepare"]').exists()).toBe(false)
    expect(banner.find('[data-testid="declaration-mark"]').exists()).toBe(false)
  })

  it('counts down to the window opening, with no way to file yet', async () => {
    freeze('2026-10-02T09:00:00+04:00')
    const banner = await mountSuspended(DeclarationBanner)
    expect(banner.get('[data-testid="declaration-banner"]').attributes('data-severity')).toBe(
      'muted',
    )
    expect(banner.get('[data-testid="filing-headline"]').text()).toBe('Opens in 3 days')
    expect(banner.get('[data-testid="declaration-prepare"]').text()).toBe('Review declaration')
    expect(banner.find('[data-testid="declaration-mark"]').exists()).toBe(false)
  })

  it('uses warning severity through the 10th', async () => {
    freeze('2026-10-10T09:00:00+04:00')
    const banner = await mountSuspended(DeclarationBanner)
    const alert = banner.get('[data-testid="declaration-banner"]')
    expect(alert.attributes('data-severity')).toBe('warning')
    expect(banner.get('[data-testid="filing-headline"]').text()).toBe('Due in 5 days')
  })

  it('uses danger severity after the 10th and shows the exact tax due', async () => {
    freeze('2026-10-12T09:00:00+04:00')
    const banner = await mountSuspended(DeclarationBanner)
    expect(banner.get('[data-testid="declaration-banner"]').attributes('data-severity')).toBe(
      'danger',
    )
    expect(banner.get('[data-testid="filing-headline"]').text()).toBe('Due in 3 days')
    expect(banner.get('[data-testid="declaration-amount"]').text()).toBe('₾ 104.51')
  })

  it('reports an overdue period after the deadline', async () => {
    freeze('2026-10-18T09:00:00+04:00')
    const banner = await mountSuspended(DeclarationBanner)
    expect(banner.get('[data-testid="declaration-banner"]').attributes('data-severity')).toBe(
      'overdue',
    )
  })

  it('shows the next period after filing and takes away the completed return actions', async () => {
    filed = [{ period: '2026-09', filedAt: '2026-10-06T10:00:00.000Z' }]
    freeze('2026-10-12T09:00:00+04:00')
    const banner = await mountSuspended(DeclarationBanner)
    expect(banner.get('.hero-filing-period').text()).toContain('October 2026 declaration')
    expect(banner.find('[data-testid="declaration-prepare"]').exists()).toBe(false)
    expect(banner.find('[data-testid="declaration-mark"]').exists()).toBe(false)
  })
})
