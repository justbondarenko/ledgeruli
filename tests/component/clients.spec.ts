import { clearNuxtData } from '#app'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { getQuery, readBody } from 'h3'
import { beforeEach, describe, expect, it } from 'vitest'
import ClientDialog from '~/components/client/ClientDialog.vue'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import ClientsPage from '~/pages/clients/index.vue'

const client = (overrides: Record<string, unknown> = {}) => ({
  id: '3c9e1f52-7a4b-4d61-8e02-5b7c9d1a4f63',
  legalName: 'Northwind Software GmbH',
  addressLine1: 'Torstraße 140',
  addressLine2: null,
  city: 'Berlin',
  postalCode: '10119',
  country: 'Germany',
  phone: null,
  email: 'ap@northwind.example',
  taxId: 'DE123456789',
  archivedAt: null,
  invoiceCount: 0,
  createdAt: '2026-09-19T10:00:00.000Z',
  updatedAt: '2026-09-19T10:00:00.000Z',
  ...overrides,
})

let listed: ReturnType<typeof client>[] = []
const queries: Record<string, unknown>[] = []
const posted: unknown[] = []

/** The list endpoint is paginated and searches server-side. */
registerEndpoint('/api/clients', {
  method: 'GET',
  handler: (event) => {
    const query = getQuery(event)
    queries.push(query)
    return { items: listed, total: listed.length, page: 1, perPage: DEFAULT_PAGE_SIZE }
  },
})

registerEndpoint('/api/clients', {
  method: 'POST',
  handler: async (event) => {
    const body = await readBody(event)
    posted.push(body)
    return client({ ...body, id: '8d2a6b10-4c37-4f92-9e15-0a3b7c6d8e21' })
  },
})

describe('clients page', () => {
  beforeEach(() => {
    listed = [client()]
    posted.length = 0
    clearNuxtData()
  })

  it('lists clients with their details and invoice count', async () => {
    listed = [
      client(),
      client({ id: '5e7b2c94-1d38-4a6f-b025-9c4e8f1a3d72', legalName: 'Acme', invoiceCount: 3 }),
    ]
    const wrapper = await mountSuspended(ClientsPage)

    expect(wrapper.findAll('[data-testid="client-row"]')).toHaveLength(2)
    expect(wrapper.text()).toContain('DE123456789')
    expect(wrapper.text()).toContain('ap@northwind.example')
    expect(wrapper.text()).toContain('Torstraße 140, Berlin, Germany')
  })

  it('marks an archived client', async () => {
    listed = [client({ archivedAt: '2026-09-19T12:00:00.000Z' })]
    const wrapper = await mountSuspended(ClientsPage)

    expect(wrapper.find('[data-testid="archived-badge"]').exists()).toBe(true)
  })

  it('shows the empty state when there are no clients', async () => {
    listed = []
    const wrapper = await mountSuspended(ClientsPage)

    expect(wrapper.find('[data-testid="clients-empty"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="client-row"]').exists()).toBe(false)
  })
})

// The dialog teleports its content to the body, so the assertions query the
// document rather than the wrapper.
function field(key: string) {
  return document.querySelector<HTMLInputElement>(`[data-testid="client-${key}"]`)!
}

async function submit() {
  document
    .querySelector('[data-testid="client-dialog"] form')!
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  // Twice: once for the request to go out, once for what the response triggers.
  await flushPromises()
  await flushPromises()
}

describe('client dialog', () => {
  beforeEach(() => {
    posted.length = 0
    document.body.innerHTML = ''
  })

  it('blocks a save with no legal name', async () => {
    await mountSuspended(ClientDialog, { props: { open: true, client: null } })

    await submit()

    expect(document.body.textContent).toContain('Legal name is required.')
    expect(posted).toHaveLength(0)
  })

  it('creates a client and hands it back for the caller to select', async () => {
    const saved: unknown[] = []
    const openChanges: boolean[] = []
    // mountSuspended wraps the component, so emits are caught as listener props
    // rather than through wrapper.emitted().
    await mountSuspended(ClientDialog, {
      props: {
        open: true,
        client: null,
        onSaved: (value: unknown) => saved.push(value),
        'onUpdate:open': (value: boolean) => openChanges.push(value),
      },
    })

    const input = field('legalName')
    input.value = 'Contoso OÜ'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    await submit()

    expect(posted[0]).toMatchObject({ legalName: 'Contoso OÜ', city: null })
    // The invoice editor selects whatever comes back, so the event has to carry it.
    expect(saved[0]).toMatchObject({ legalName: 'Contoso OÜ' })
    expect(openChanges.at(-1)).toBe(false)
  })

  it('prefills the client being edited', async () => {
    await mountSuspended(ClientDialog, { props: { open: true, client: client() } })

    expect(field('legalName').value).toBe('Northwind Software GmbH')
    // A NULL column shows as an empty input, not "null".
    expect(field('phone').value).toBe('')
  })
})

describe('clients search', () => {
  beforeEach(() => {
    listed = [client()]
    queries.length = 0
    clearNuxtData()
  })

  it('asks the server for the search, rather than filtering what it has', async () => {
    const wrapper = await mountSuspended(ClientsPage)
    await wrapper.get('[data-testid="search-input"]').setValue('northwind')
    // Debounced: a keystroke is not a query.
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(queries.at(-1)).toMatchObject({ search: 'northwind' })
  })

  it('starts again at page one when the search changes', async () => {
    const wrapper = await mountSuspended(ClientsPage)
    await wrapper.get('[data-testid="search-input"]').setValue('acme')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    // Page 4 of a list that just became one page long has nothing on it.
    expect(queries.at(-1)).toMatchObject({ page: '1' })
  })

  it('says so when the server found nothing', async () => {
    listed = []
    const wrapper = await mountSuspended(ClientsPage)
    await wrapper.get('[data-testid="search-input"]').setValue('zzzz')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(wrapper.find('[data-testid="clients-no-matches"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="clients-empty"]').exists()).toBe(false)
  })
})
