import { clearNuxtData } from '#app'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import SettingsPage from '~/pages/settings.vue'

const storedProfile = {
  legalName: 'Alex Example IE',
  addressLine1: '12 Rustaveli Ave',
  addressLine2: null,
  city: 'Tbilisi',
  postalCode: '0108',
  country: 'Georgia',
  phone: null,
  email: 'me@example.com',
  taxId: '123456789',
  updatedAt: '2026-09-19T10:00:00.000Z',
}

const accounts = [
  {
    id: '9f2b4d6a-1c3e-4f58-9a2b-7c1d5e8f0a31',
    label: 'Bank of Georgia USD',
    beneficiary: 'Alex Example',
    bankName: 'Bank of Georgia',
    iban: 'GE29NB0000000101904917',
    swift: 'BAGAGE22',
    isDefault: true,
    createdAt: '2026-09-19T10:00:00.000Z',
    updatedAt: '2026-09-19T10:00:00.000Z',
  },
  {
    id: '4a7c9e21-8b0d-4f13-9c62-3d5a1e7b4f88',
    label: 'TBC EUR',
    beneficiary: 'Alex Example',
    bankName: 'TBC Bank',
    iban: 'GE60TB1111111111111111',
    swift: 'TBCBGE22',
    isDefault: false,
    createdAt: '2026-09-19T11:00:00.000Z',
    updatedAt: '2026-09-19T11:00:00.000Z',
  },
]

let currentProfile: typeof storedProfile | null = storedProfile
const puts: unknown[] = []

registerEndpoint('/api/profile', {
  method: 'GET',
  handler: () => currentProfile,
})

registerEndpoint('/api/bank-accounts', {
  method: 'GET',
  handler: () => accounts,
})

registerEndpoint('/api/profile', {
  method: 'PUT',
  handler: async (event) => {
    const body = await readBody(event)
    puts.push(body)
    return { ...storedProfile, ...body }
  },
})

describe('profile page', () => {
  beforeEach(() => {
    currentProfile = storedProfile
    puts.length = 0
    // useFetch caches by URL, so without this every test after the first reads
    // the previous test's profile.
    clearNuxtData()
  })

  it('prefills the stored business details', async () => {
    const wrapper = await mountSuspended(SettingsPage)

    expect(
      (wrapper.get('[data-testid="profile-legalName"]').element as HTMLInputElement).value,
    ).toBe('Alex Example IE')
    expect((wrapper.get('[data-testid="profile-taxId"]').element as HTMLInputElement).value).toBe(
      '123456789',
    )
    // The column is NULL and the input is blank, not the string "null".
    expect((wrapper.get('[data-testid="profile-phone"]').element as HTMLInputElement).value).toBe(
      '',
    )
  })

  it('lists the bank accounts and marks only the default one', async () => {
    const wrapper = await mountSuspended(SettingsPage)

    expect(wrapper.findAll('[data-testid="bank-account-row"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid="default-badge"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('GE29NB0000000101904917')
  })

  it('blocks the save and names the missing field', async () => {
    currentProfile = null
    const wrapper = await mountSuspended(SettingsPage)

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Tax ID is required.')
    expect(wrapper.text()).toContain('Legal name is required.')
  })

  it('sends the edited details, with blank optional fields as null', async () => {
    const wrapper = await mountSuspended(SettingsPage)

    await wrapper.get('[data-testid="profile-city"]').setValue('Batumi')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(puts).toHaveLength(1)
    expect(puts[0]).toMatchObject({ city: 'Batumi', phone: null, addressLine2: null })
  })
})
