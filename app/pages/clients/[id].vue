<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { ArrowLeft, FileText, Pencil, Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { Client } from '#shared/schemas/client'
import type { Invoice } from '#shared/schemas/invoice'
import type { Paginated } from '#shared/schemas/pagination'
import { formatDate } from '#shared/utils/dates'
import { addDecimals } from '#shared/utils/decimal'
import EmptyState from '@/components/EmptyState.vue'
import ClientDialog from '@/components/client/ClientDialog.vue'
import InvoiceStatusBadge from '@/components/invoice/StatusBadge.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const route = useRoute()
const id = route.params.id as string

const { data: client, refresh } = await useFetch<Client>(`/api/clients/${id}`)
if (!client.value) throw createError({ statusCode: 404, statusMessage: 'Client not found' })

useHead({ title: computed(() => client.value?.legalName ?? 'Client') })

// One client's invoices, all of them: this list is short by nature, so it asks
// for the largest page rather than carrying a pager of its own.
const { data: invoicePage, refresh: refreshInvoices } = await useFetch<Paginated<Invoice>>(
  '/api/invoices',
  {
    query: { clientId: id, perPage: 50 },
    default: () => ({ items: [], total: 0, page: 1, perPage: 50 }),
  },
)

const invoices = computed(() => invoicePage.value.items)

const editing = ref(false)

const address = computed(() =>
  [
    client.value?.addressLine1,
    client.value?.addressLine2,
    [client.value?.postalCode, client.value?.city].filter(Boolean).join(' '),
    client.value?.country,
  ].filter((line): line is string => Boolean(line)),
)

const details = computed(() => [
  { label: 'Tax ID', value: client.value?.taxId },
  { label: 'Email', value: client.value?.email },
  { label: 'Phone', value: client.value?.phone },
])

/**
 * Billed is every invoice that exists; paid is what actually arrived, which is
 * rarely the same number. Drafts and void invoices count towards neither.
 */
const totals = computed(() => {
  const live = invoices.value.filter((invoice) => invoice.status !== 'void')
  const issued = live.filter((invoice) => invoice.status !== 'draft')
  const paid = live.filter((invoice) => invoice.status === 'paid')

  return {
    count: invoices.value.length,
    outstanding: issued.filter((invoice) => invoice.status === 'issued').length,
    billed: issued.reduce((total, invoice) => addDecimals(total, invoice.total), '0'),
    received: paid.reduce((total, invoice) => addDecimals(total, invoice.paidAmount ?? '0'), '0'),
    // Per-currency totals would need the invoices to agree on one; they do in
    // practice, so the first invoice's currency labels the figures.
    currency: issued[0]?.currency ?? 'USD',
  }
})
</script>

<template>
  <div v-if="client" class="flex w-full flex-col gap-lg">
    <PageHeader :title="client.legalName">
      <template #leading>
        <Button variant="ghost" size="icon" @click="navigateTo('/clients')">
          <ArrowLeft />
          <span class="sr-only">Back to clients</span>
        </Button>
      </template>
      <template #badge>
        <span
          v-if="client.archivedAt"
          class="rounded-md bg-muted/60 px-2 py-0.5 font-sans text-xs font-medium text-muted-foreground"
          data-testid="archived-badge"
        >
          Archived
        </span>
      </template>
      <template #actions>
        <Button size="lg" variant="outline" data-testid="client-edit" @click="editing = true">
          <Pencil data-icon="inline-start" />
          Edit
        </Button>
        <Button
          size="lg"
          data-testid="client-new-invoice"
          @click="navigateTo(`/invoices/new?client=${id}`)"
        >
          <Plus data-icon="inline-start" />
          New invoice
        </Button>
      </template>
    </PageHeader>

    <div class="grid gap-base lg:grid-cols-[320px_minmax(0,1fr)]">
      <Card class="h-fit min-w-0">
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent class="flex flex-col gap-base text-body-sm">
          <div v-if="address.length > 0" class="flex flex-col" data-testid="client-address">
            <span class="font-sans text-xs font-medium text-muted-foreground">Address</span>
            <span v-for="line in address" :key="line">{{ line }}</span>
          </div>

          <div v-for="detail in details" :key="detail.label" class="flex flex-col">
            <span class="font-sans text-xs font-medium text-muted-foreground">
              {{ detail.label }}
            </span>
            <span :class="detail.value ? '' : 'text-muted-foreground'">
              {{ detail.value || '—' }}
            </span>
          </div>
        </CardContent>
      </Card>

      <div class="flex min-w-0 flex-col gap-base">
        <Card>
          <CardContent class="grid grid-cols-2 gap-base sm:grid-cols-4">
            <div class="flex flex-col">
              <span class="font-sans text-xs font-medium text-muted-foreground"> Invoices </span>
              <span class="tabular-nums text-heading-sm" data-testid="client-invoice-count">
                <AnimatedNumber :value="totals.count" />
              </span>
            </div>
            <div class="flex flex-col">
              <span class="font-sans text-xs font-medium text-muted-foreground">
                Awaiting payment
              </span>
              <span class="tabular-nums text-heading-sm"><AnimatedNumber :value="totals.outstanding" /></span>
            </div>
            <div class="flex flex-col">
              <span class="font-sans text-xs font-medium text-muted-foreground">Billed</span>
              <span class="tabular-nums text-heading-sm" data-testid="client-billed">
                <MoneyValue motion="enter" :amount="totals.billed" :currency="totals.currency" />
              </span>
            </div>
            <div class="flex flex-col">
              <span class="font-sans text-xs font-medium text-muted-foreground"> Received </span>
              <span class="tabular-nums text-heading-sm" data-testid="client-received">
                <MoneyValue motion="enter" :amount="totals.received" :currency="totals.currency" />
              </span>
            </div>
          </CardContent>
        </Card>

        <EmptyState
          v-if="invoices.length === 0"
          :icon="FileText"
          title="No invoices yet"
          :description="`Nothing has been billed to ${client.legalName}.`"
          test-id="client-invoices-empty"
        >
          <Button variant="outline" @click="navigateTo(`/invoices/new?client=${id}`)">
            <Plus class="size-4" />
            New invoice
          </Button>
        </EmptyState>

        <div v-else class="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
          <Table class="text-base">
            <TableHeader>
              <TableRow>
                <TableHead class="w-[170px]">Number</TableHead>
                <TableHead class="w-[160px]">Issued</TableHead>
                <TableHead class="w-[160px]">Pay until</TableHead>
                <TableHead class="text-right">Total</TableHead>
                <TableHead class="w-[120px] text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <MotionRows>
                <TableRow
                  v-for="invoice in invoices"
                  v-row-change="JSON.stringify(invoice)"
                  :key="invoice.id"
                  class="cursor-pointer transition-colors hover:bg-muted/50"
                  data-testid="client-invoice-row"
                  @click="navigateTo(`/invoices/${invoice.id}`)"
                >
                  <TableCell class="tabular-nums font-medium">
                    <NuxtLink
                      :to="`/invoices/${invoice.id}`"
                      class="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                      data-testid="client-invoice-link"
                      @click.stop
                    >
                      {{ invoice.number ?? '—' }}
                    </NuxtLink>
                  </TableCell>
                  <TableCell class="whitespace-nowrap">{{ formatDate(invoice.issueDate) }}</TableCell>
                  <TableCell class="whitespace-nowrap">{{ formatDate(invoice.dueDate) }}</TableCell>
                  <TableCell class="text-right tabular-nums font-semibold">
                    <MoneyValue :amount="invoice.total" :currency="invoice.currency" />
                  </TableCell>
                  <TableCell class="text-center">
                    <InvoiceStatusBadge :invoice="invoice" />
                  </TableCell>
                </TableRow>
              </MotionRows>
            </TableBody>
          </Table>
        </div>

        <div
          v-if="invoices.length > 0"
          class="flex flex-col gap-sm md:hidden"
          data-testid="client-invoice-cards"
        >
          <MotionRows>
            <Card
              v-for="invoice in invoices"
              v-row-change="JSON.stringify(invoice)"
              :key="invoice.id"
              class="cursor-pointer border border-border shadow-none transition-colors hover:border-foreground/30"
              data-testid="client-invoice-card"
              @click="navigateTo(`/invoices/${invoice.id}`)"
            >
              <CardHeader>
                <div class="flex items-start justify-between gap-sm">
                  <div class="flex min-w-0 flex-col gap-xs">
                    <span class="tabular-nums font-medium">{{ invoice.number ?? 'Draft' }}</span>
                    <span class="text-body-sm text-muted-foreground">
                      Pay until {{ formatDate(invoice.dueDate) }}
                    </span>
                  </div>
                  <InvoiceStatusBadge :invoice="invoice" />
                </div>
              </CardHeader>
              <CardContent class="flex items-center justify-between text-body-sm">
                <span class="text-muted-foreground">Total</span>
                <span class="tabular-nums font-semibold text-foreground">
                  <MoneyValue :amount="invoice.total" :currency="invoice.currency" />
                </span>
              </CardContent>
            </Card>
          </MotionRows>
        </div>
      </div>
    </div>

    <ClientDialog
      v-model:open="editing"
      :client="client"
      @saved="
        () => {
          refresh()
          refreshInvoices()
        }
      "
    />
  </div>
</template>
