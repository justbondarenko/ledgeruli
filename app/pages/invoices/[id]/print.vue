<script setup lang="ts">
import { onMounted } from 'vue'
import type { Invoice } from '#shared/schemas/invoice'
import InvoiceDocumentView from '@/components/invoice/Document.vue'

// No shell, no navigation: this route exists to be handed to the printer.
definePageMeta({ layout: false })

const route = useRoute()
const id = route.params.id as string

const { data: invoice } = await useFetch<Invoice>(`/api/invoices/${id}`)
if (!invoice.value) throw createError({ statusCode: 404, statusMessage: 'Invoice not found' })

const { data: next } = invoice.value.number
  ? { data: ref<{ number: string } | null>(null) }
  : await useFetch<{ number: string }>('/api/invoice-number')

useHead({ title: invoice.value.number ?? 'Draft invoice' })

// Opening the print dialog is the whole point of the route. Closing the page
// afterwards is not: `afterprint` fires immediately where printing is a no-op,
// which navigates away from a page that was never shown.
onMounted(() => window.print())
</script>

<template>
  <div class="print-view flex min-h-screen flex-col items-center gap-base p-base print:p-0">
    <NuxtLink :to="`/invoices/${id}`" class="print-back" data-print-hide>
      ← Back to the invoice
    </NuxtLink>

    <InvoiceDocumentView
      v-if="invoice"
      class="paper-preview"
      :invoice="invoice"
      :provisional-number="next?.number ?? null"
    />
  </div>
</template>
