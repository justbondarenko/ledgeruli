import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RecordForm from '~/components/record/Form.vue'

const savedRecord = {
  id: '748b732b-6a9b-4a4b-a61b-a1f1144566d4',
  date: '2026-09-18',
  amount: '100',
  currency: 'USD' as const,
  rate: '2.6076',
  rateValidFrom: '2026-09-18T00:00:00.000Z',
  gelAmount: '260.76',
  notes: null,
  attachments: [],
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
}

let endpointCalls = 0
let endpointResponse: Promise<typeof savedRecord> | typeof savedRecord = savedRecord

registerEndpoint('/api/records', {
  method: 'POST',
  handler: () => {
    endpointCalls += 1
    return endpointResponse
  },
})

registerEndpoint('/api/rate', {
  method: 'GET',
  handler: () => ({
    date: '2026-09-18',
    currency: 'USD',
    rate: '2.6076',
    validFromDate: '2026-09-18T00:00:00.000Z',
  }),
})

afterEach(() => {
  endpointCalls = 0
  endpointResponse = savedRecord
})

describe('entry form', () => {
  it('defaults to today and USD', async () => {
    const page = await mountSuspended(RecordForm)

    expect(page.get('#record-date').text()).toMatch(/\w+ \d{1,2}, \d{4}/)
    expect(page.get('#record-currency').text()).toContain('USD')
  })

  it('displays rate and shows dash for converted amount until amount is entered', async () => {
    const page = await mountSuspended(RecordForm)
    await flushPromises()

    expect(page.get('[data-testid="nbg-rate"]').text()).toContain('1 USD = 2.6076 GEL')
    expect(page.get('[data-testid="converted-amount"]').text()).toContain('—')

    await page.get('#record-amount').setValue('150')
    expect(page.get('[data-testid="converted-amount"]').text()).toContain('391.14 GEL')
  })

  it('shows validation before submitting an empty amount', async () => {
    const page = await mountSuspended(RecordForm)

    await page.get('form').trigger('submit')

    expect(page.text()).toContain('Enter a valid amount greater than zero.')
    expect(endpointCalls).toBe(0)
  })

  it('disables the save button while a record is being saved', async () => {
    let finish: ((value: typeof savedRecord) => void) | undefined
    endpointResponse = new Promise<typeof savedRecord>((resolve) => {
      finish = resolve
    })
    const page = await mountSuspended(RecordForm)
    await page.get('#record-amount').setValue('100')

    await page.get('form').trigger('submit')
    await page.vm.$nextTick()

    const button = page.get('button[type="submit"]')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('aria-busy')).toBe('true')
    expect(button.attributes('aria-label')).toBe('Save record')
    expect(button.find('[data-status-icon="button"]').exists()).toBe(false)

    await vi.waitFor(() => expect(endpointCalls).toBe(1))
    expect(finish).toBeTypeOf('function')
    finish?.(savedRecord)
    await flushPromises()
    // The form reports a save by emitting; its host dialog closes and toasts.
    await vi.waitFor(() => expect(page.emitted('saved')).toBeTruthy())
    expect(page.emitted('saved')?.[0]?.[0]).toMatchObject({ gelAmount: '260.76' })
  })

  it('disables the save button when exchange rate is loading or unavailable', async () => {
    const page = await mountSuspended(RecordForm)
    const button = page.get('button[type="submit"]')
    expect(button.attributes('disabled')).toBeDefined()

    await flushPromises()
    expect(button.attributes('disabled')).toBeUndefined()
  })
})
