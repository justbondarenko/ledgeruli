<script setup lang="ts">
import { Landmark } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { Client } from '#shared/schemas/client'
import type { Paginated } from '#shared/schemas/pagination'
import type { BankAccount, Profile } from '#shared/schemas/profile'
import EmptyState from '@/components/EmptyState.vue'
import InvoiceEditor from '@/components/invoice/Editor.vue'
import { Button } from '@/components/ui/button'

useHead({ title: 'New invoice' })

const route = useRoute()
const initialClientId = typeof route.query.client === 'string' ? route.query.client : null

const [{ data: clients }, { data: bankAccounts }, { data: profile }, { data: next }] =
  await Promise.all([
    // The picker wants every client, and the list endpoint pages: ask for the
    // largest page rather than carrying a pager into a select.
    useFetch<Paginated<Client>>('/api/clients', {
      query: { perPage: 50 },
      default: () => ({ items: [], total: 0, page: 1, perPage: 50 }),
    }),
    useFetch<BankAccount[]>('/api/bank-accounts', { default: () => [] }),
    useFetch<Profile | null>('/api/profile'),
    useFetch<{ number: string }>('/api/invoice-number'),
  ])

/**
 * The client this page was opened for may sit past the page of options, so it
 * is fetched by id and put at the front.
 * ponytail: first 50 alphabetically; make the picker a searchable combobox if
 * the client list ever outgrows one page of choices.
 */
const { data: linkedClient } = initialClientId
  ? await useFetch<Client>(`/api/clients/${initialClientId}`)
  : { data: ref<Client | null>(null) }

const clientOptions = computed(() => {
  const options = clients.value.items
  const linked = linkedClient.value
  return linked && !options.some((option) => option.id === linked.id)
    ? [linked, ...options]
    : options
})

// Everything an invoice copies has to exist before there is anything to copy.
const missing = computed(() => {
  const gaps: string[] = []
  if (!profile.value) gaps.push('your business details')
  if (bankAccounts.value.length === 0) gaps.push('a bank account')
  if (clientOptions.value.length === 0) gaps.push('a client')
  return gaps
})
</script>

<template>
  <div v-if="missing.length > 0" class="flex flex-col gap-lg">
    <PageHeader title="New invoice" />
    <EmptyState
      :icon="Landmark"
      title="Not ready to invoice yet"
      :description="`An invoice needs ${missing.join(', ')}.`"
      test-id="invoice-prerequisites"
    >
      <div class="flex gap-sm">
        <Button v-if="!profile || bankAccounts.length === 0" @click="navigateTo('/settings')">
          Open Settings
        </Button>
        <Button v-if="clientOptions.length === 0" variant="outline" @click="navigateTo('/clients')">
          Add a client
        </Button>
      </div>
    </EmptyState>
  </div>

  <InvoiceEditor
    v-else
    :clients="clientOptions"
    :bank-accounts="bankAccounts"
    :issuer="profile ?? null"
    :provisional-number="next?.number ?? null"
    :initial-client-id="initialClientId"
  />
</template>
