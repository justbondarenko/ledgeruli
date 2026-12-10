<script setup lang="ts">
import { computed } from 'vue'
import type { Client } from '#shared/schemas/client'
import type { Paginated } from '#shared/schemas/pagination'
import type { Invoice } from '#shared/schemas/invoice'
import type { BankAccount, Profile } from '#shared/schemas/profile'
import InvoiceEditor from '@/components/invoice/Editor.vue'

const route = useRoute()
const id = route.params.id as string

const { data: invoice } = await useFetch<Invoice>(`/api/invoices/${id}`)
if (!invoice.value) throw createError({ statusCode: 404, statusMessage: 'Invoice not found' })
// Editing is for drafts. The API refuses anything else, and so does the route.
if (invoice.value.status !== 'draft') await navigateTo(`/invoices/${id}`, { replace: true })

useHead({ title: 'Edit draft' })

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
    // A draft under edit is still unnumbered, so the preview shows the one it
    // would be issued with, exactly as /invoices/new does.
    useFetch<{ number: string }>('/api/invoice-number'),
  ])

/**
 * The invoice's own client may sit past the page of options, so it is put at
 * the front of them rather than reading as unset.
 */
const clientOptions = computed(() => {
  const options = clients.value.items
  const current = invoice.value?.clientId
  if (!current || options.some((option) => option.id === current)) return options

  const fromInvoice = invoice.value && {
    ...invoice.value.client,
    id: current,
    archivedAt: null,
    invoiceCount: 0,
    createdAt: invoice.value.createdAt,
    updatedAt: invoice.value.updatedAt,
  }
  return fromInvoice ? [fromInvoice as Client, ...options] : options
})
</script>

<template>
  <InvoiceEditor
    v-if="invoice"
    :invoice="invoice"
    :clients="clientOptions"
    :bank-accounts="bankAccounts"
    :issuer="profile ?? null"
    :provisional-number="next?.number ?? null"
  />
</template>
