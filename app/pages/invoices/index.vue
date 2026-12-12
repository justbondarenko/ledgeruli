<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { Ban, Copy, FileText, Pencil, Plus, Printer, Trash2 } from '@lucide/vue'
import { refDebounced } from '@vueuse/core'
import { computed, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { showDeleteToast, showSuccessToast } from '@/lib/statusToast'
import type { Invoice, InvoiceStatus } from '#shared/schemas/invoice'
import type { Paginated } from '#shared/schemas/pagination'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import { canEdit, canTransition } from '#shared/utils/invoice'
import { formatDate } from '#shared/utils/dates'
import EmptyState from '@/components/EmptyState.vue'
import DataPagination from '@/components/DataPagination.vue'
import SearchInput from '@/components/SearchInput.vue'
import InvoiceStatusBadge from '@/components/invoice/StatusBadge.vue'
import VoidDialog from '@/components/invoice/VoidDialog.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

useHead({ title: 'Invoices' })

const ALL = 'all'
const status = ref<InvoiceStatus | typeof ALL>(ALL)
const search = ref('')
const page = ref(1)
const perPage = ref(DEFAULT_PAGE_SIZE)

// A keystroke is not a query: the request waits until the typing stops.
const debouncedSearch = refDebounced(search, 250)

// Filtering is the server's job now that only one page is fetched — a search
// over the rows in hand would only ever find what is already on screen.
const {
  data: result,
  status: fetchStatus,
  refresh,
} = await useFetch<Paginated<Invoice>>('/api/invoices', {
  query: {
    status: computed(() => (status.value === ALL ? undefined : status.value)),
    search: computed(() => debouncedSearch.value.trim() || undefined),
    page,
    perPage,
  },
  default: () => ({ items: [], total: 0, page: 1, perPage: DEFAULT_PAGE_SIZE }),
})

const invoices = computed(() => result.value.items)
const isFiltered = computed(() => status.value !== ALL || Boolean(debouncedSearch.value.trim()))

// Page 7 of a list that just became two pages long has nothing on it.
watch([debouncedSearch, status, perPage], () => {
  page.value = 1
})

const deleting = ref<Invoice | null>(null)
const voiding = ref<Invoice | null>(null)
const draftClientName = computed<string>(
  (previous) => deleting.value?.client.legalName ?? previous ?? '',
)
const invoiceToVoid = computed<Invoice | undefined>((previous) => voiding.value ?? previous)

function apiMessage(error: unknown, fallback: string) {
  const payload = error as { data?: { data?: { error?: { message?: string } } } }
  return payload.data?.data?.error?.message ?? fallback
}

const duplicating = reactive(new Set<string>())
async function duplicate(invoice: Invoice) {
  duplicating.add(invoice.id)
  try {
    const copy = await $fetch<Invoice>(`/api/invoices/${invoice.id}/duplicate`, { method: 'POST' })
    showSuccessToast('Copied into a new draft.')
    await navigateTo(`/invoices/${copy.id}/edit`)
  } catch (error) {
    toast.error(apiMessage(error, 'The invoice could not be duplicated.'))
  } finally {
    duplicating.delete(invoice.id)
  }
}

const confirmingDelete = ref(false)
async function confirmDelete() {
  if (!deleting.value) return
  confirmingDelete.value = true
  try {
    await $fetch(`/api/invoices/${deleting.value.id}`, { method: 'DELETE' })
    await refresh()
    showDeleteToast('Draft deleted.')
  } catch (error) {
    toast.error(apiMessage(error, 'The invoice could not be deleted.'))
  } finally {
    confirmingDelete.value = false
    deleting.value = null
  }
}
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <PageHeader title="Invoices">
      <template #actions>
        <Button size="lg" data-testid="new-invoice" @click="navigateTo('/invoices/new')">
          <Plus data-icon="inline-start" />
          New invoice
        </Button>
      </template>
    </PageHeader>

    <div class="filter-bar">
      <SearchInput v-model="search" placeholder="Number, client or amount" />
      <Select
        :model-value="status"
        @update:model-value="(value) => (status = value as InvoiceStatus | typeof ALL)"
      >
        <SelectTrigger
          class="w-[160px] data-[size=default]:h-9"
          aria-label="Filter by invoice status"
          :data-filtered="status !== ALL"
          data-testid="invoice-status-filter"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem :value="ALL">All statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="issued">Issued</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="void">Void</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>

    <FilterResults :batch-key="JSON.stringify([debouncedSearch, status, page, perPage])"
      :pending="fetchStatus === 'pending'"
      :action-pending="confirmingDelete"
      :has-results="invoices.length > 0"
      label="invoices"
    >
      <template #loading>
        <ListSkeleton kind="invoices" data-testid="invoices-loading" />
      </template>

      <EmptyState
        v-if="invoices.length === 0 && isFiltered"
        :icon="FileText"
        title="No matching invoices"
        description="Nothing here matches those filters."
        test-id="invoices-no-matches"
      >
        <Button
          variant="outline"
          @click="
            () => {
              search = ''
              status = ALL
            }
          "
        >
          Clear filters
        </Button>
      </EmptyState>

      <EmptyState
        v-else-if="invoices.length === 0"
        :icon="FileText"
        title="No invoices yet"
        description="Draft one, then issue it when the wording is right."
        test-id="invoices-empty"
      >
        <Button variant="outline" @click="navigateTo('/invoices/new')">
          <Plus class="size-4" />
          New invoice
        </Button>
      </EmptyState>

      <template v-else>
        <div class="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
          <Table class="text-base">
            <TableHeader>
              <TableRow>
                <TableHead class="w-[170px]">Number</TableHead>
                <TableHead>Client</TableHead>
                <TableHead class="w-[160px]">Issued</TableHead>
                <TableHead class="w-[160px]">Pay until</TableHead>
                <TableHead class="w-[140px] text-right">Total</TableHead>
                <TableHead class="w-[120px] text-center">Status</TableHead>
                <TableHead class="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <MotionRows>
                <TableRow
                  v-for="invoice in invoices"
                  v-row-change="JSON.stringify(invoice)"
                  :key="invoice.id"
                  class="cursor-pointer transition-colors hover:bg-muted/50"
                  data-testid="invoice-row"
                  @click="navigateTo(`/invoices/${invoice.id}`)"
                >
                  <TableCell class="tabular-nums font-medium">{{ invoice.number ?? '—' }}</TableCell>
                  <TableCell>{{ invoice.client.legalName }}</TableCell>
                  <TableCell class="whitespace-nowrap">{{ formatDate(invoice.issueDate) }}</TableCell>
                  <TableCell class="whitespace-nowrap">{{ formatDate(invoice.dueDate) }}</TableCell>
                  <TableCell class="text-right tabular-nums font-semibold">
                    <MoneyValue :amount="invoice.total" :currency="invoice.currency" />
                  </TableCell>
                  <TableCell class="text-center">
                    <InvoiceStatusBadge :invoice="invoice" />
                  </TableCell>
                  <TableCell class="text-right" @click.stop>
                    <DropdownMenu>
                      <ActionMenuTrigger
                        :label="`Actions for ${invoice.number ?? invoice.client.legalName}`"
                        :pending="duplicating.has(invoice.id)"
                        :pending-label="`Duplicating ${invoice.number ?? invoice.client.legalName}…`"
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem @click="navigateTo(`/invoices/${invoice.id}`)">
                          <FileText class="size-4" />
                          View
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          v-if="canEdit(invoice.status)"
                          @click="navigateTo(`/invoices/${invoice.id}/edit`)"
                        >
                          <Pencil class="size-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="duplicate(invoice)">
                          <Copy class="size-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="navigateTo(`/invoices/${invoice.id}/print`)">
                          <Printer class="size-4" />
                          Download PDF
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          v-if="canTransition(invoice.status, 'void')"
                          variant="destructive"
                          @click="voiding = invoice"
                        >
                          <Ban class="size-4" />
                          Void
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          v-if="canEdit(invoice.status)"
                          variant="destructive"
                          @click="deleting = invoice"
                        >
                          <Trash2 class="size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              </MotionRows>
            </TableBody>
          </Table>
        </div>

        <div class="flex flex-col gap-base md:hidden" data-testid="invoice-cards">
          <MotionRows>
            <Card
              v-for="invoice in invoices"
              v-row-change="JSON.stringify(invoice)"
              :key="invoice.id"
              class="cursor-pointer border border-border shadow-none transition-colors hover:border-foreground/30"
              @click="navigateTo(`/invoices/${invoice.id}`)"
            >
              <CardHeader>
                <div class="flex items-start justify-between gap-sm">
                  <div class="flex flex-col gap-xs">
                    <span class="tabular-nums font-medium">{{ invoice.number ?? 'Draft' }}</span>
                    <span class="text-body-sm text-muted-foreground">
                      {{ invoice.client.legalName }}
                    </span>
                  </div>
                  <InvoiceStatusBadge :invoice="invoice" />
                </div>
              </CardHeader>
              <CardContent class="flex flex-col gap-1 text-body-sm text-muted-foreground">
                <div class="flex justify-between">
                  <span>Pay until</span>
                  <span class="text-foreground">{{ formatDate(invoice.dueDate) }}</span>
                </div>
                <div class="flex justify-between">
                  <span>Total</span>
                  <span class="tabular-nums font-semibold text-foreground">
                    <MoneyValue :amount="invoice.total" :currency="invoice.currency" />
                  </span>
                </div>
              </CardContent>
            </Card>
          </MotionRows>
        </div>
      </template>
    </FilterResults>

    <DataPagination
      v-if="invoices.length > 0"
      :result="result"
      label="invoices"
      @update:page="(value) => (page = value)"
      @update:per-page="(value) => (perPage = value)"
    />

    <VoidDialog
      v-if="invoiceToVoid"
      :open="Boolean(voiding)"
      :invoice="invoiceToVoid"
      @update:open="(value) => !value && (voiding = null)"
      @voided="refresh()"
    />

    <Dialog :open="Boolean(deleting)" @update:open="(value) => !value && (deleting = null)">
      <DialogContent class="sm:max-w-[425px]" data-testid="delete-invoice-dialog">
        <DialogHeader>
          <DangerTitle :pending="confirmingDelete">Delete draft</DangerTitle>
          <DialogDescription>
            Delete this draft for {{ draftClientName }}? It has no number yet, so nothing in the
            sequence is lost.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="gap-sm sm:gap-0">
          <ActionButton
            action="cancel"
            label="Cancel"
            variant="outline"
            :disabled="confirmingDelete"
            @click="deleting = null"
          />
          <ActionButton
            variant="destructive"
            action="delete"
            label="Delete"
            :loading="confirmingDelete"
            pending-label="Deleting…"
            data-testid="confirm-delete-invoice"
            @click="confirmDelete"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
