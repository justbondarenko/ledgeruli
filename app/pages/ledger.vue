<script setup lang="ts">
import { Coins, DollarSign, Euro, Inbox, Plus, Receipt } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import type { LedgerRecord } from '#shared/schemas/record'
import type { Paginated } from '#shared/schemas/pagination'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import EmptyState from '@/components/EmptyState.vue'
import StatCard from '@/components/StatCard.vue'
import DataPagination from '@/components/DataPagination.vue'
import CardList from '@/components/ledger/CardList.vue'
import MonthFilter from '@/components/ledger/MonthFilter.vue'
import Table from '@/components/ledger/Table.vue'
import CreateDialog from '@/components/record/CreateDialog.vue'
import DeleteDialog from '@/components/record/DeleteDialog.vue'
import EditDialog from '@/components/record/EditDialog.vue'
import ViewDialog from '@/components/record/ViewDialog.vue'
import { Button } from '@/components/ui/button'

useHead({ title: 'Ledger' })

/** The records endpoint's page, which carries the period's totals with it. */
type ListRecordsPage = Paginated<LedgerRecord> & {
  totals: { totalUsd: string; totalEur: string; totalGel: string; hasEur: boolean }
}

const route = useRoute()
const router = useRouter()

const selectedMonth = ref(typeof route.query.month === 'string' ? route.query.month : '')

watch(
  () => route.query.month,
  (val) => {
    selectedMonth.value = typeof val === 'string' ? val : ''
  },
)

function onMonthChange(month: string) {
  selectedMonth.value = month
  router.push({
    query: {
      ...route.query,
      month: month || undefined,
    },
  })
}

const page = ref(1)
const perPage = ref(DEFAULT_PAGE_SIZE)

function emptyPage(): ListRecordsPage {
  return {
    items: [],
    total: 0,
    page: 1,
    perPage: perPage.value,
    totals: { totalUsd: '0', totalEur: '0', totalGel: '0', hasEur: false },
  }
}

const result = ref<ListRecordsPage>(emptyPage())
const records = computed(() => result.value.items)
const loading = ref(false)

async function refresh() {
  loading.value = true
  try {
    result.value = await $fetch<ListRecordsPage>('/api/records', {
      query: {
        month: selectedMonth.value || undefined,
        page: page.value,
        perPage: perPage.value,
      },
    })
  } catch {
    result.value = emptyPage()
  } finally {
    loading.value = false
  }
}

/**
 * The months come from their own endpoint: the filter has to offer every month
 * the ledger holds, and one page of records does not know them.
 */
const { data: availableMonths } = await useFetch<string[]>('/api/record-months', {
  default: () => [],
})

/**
 * Totalled by the server over the whole period. A page of rows would add up to
 * a figure that means nothing on a declaration.
 */
const totals = computed(() => result.value.totals)

const createDialogOpen = ref(false)

const editingRecord = ref<LedgerRecord | null>(null)
const editDialogOpen = ref(false)

const deletingRecord = ref<LedgerRecord | null>(null)
const deleteDialogOpen = ref(false)

const openingRecord = ref(false)
const showRecordProgress = useDelayedLoading(openingRecord)
const handoff = ref(false)
const viewingRecord = ref<LedgerRecord | null>(null)
const viewDialogOpen = ref(false)

function openView(record: LedgerRecord) {
  viewingRecord.value = record
  viewDialogOpen.value = true
}

function openEdit(record: LedgerRecord, fromView = false) {
  handoff.value = fromView
  editingRecord.value = record
  editDialogOpen.value = true
}

function openEditFromView(record: LedgerRecord) {
  viewDialogOpen.value = false
  openEdit(record, true)
}

function openDelete(record: LedgerRecord, fromView = false) {
  handoff.value = fromView
  deletingRecord.value = record
  deleteDialogOpen.value = true
}

function openDeleteFromView(record: LedgerRecord) {
  viewDialogOpen.value = false
  openDelete(record, true)
}

function onRecordUpdated(updated: LedgerRecord) {
  if (editingRecord.value?.id === updated.id) {
    editingRecord.value = updated
  }
  refresh()
}

function onRecordDeleted() {
  refresh()
}
const hydrated = ref(false)
onMounted(async () => {
  hydrated.value = true
  await refresh()

  // An invoice links here by record id. The record may sit outside the current
  // month filter, so it is fetched by id rather than looked for in the list.
  const recordId = route.query.record
  if (typeof recordId !== 'string') return
  openingRecord.value = true
  try {
    openView(await $fetch<LedgerRecord>(`/api/records/${recordId}`))
  } catch {
    toast.error('That record no longer exists.')
  } finally {
    openingRecord.value = false
  }
})

watch([selectedMonth, page, perPage], () => {
  refresh()
})

// A narrower period is a shorter list, and page 4 of it may not exist.
watch([selectedMonth, perPage], () => {
  page.value = 1
})
</script>

<template>
  <div :data-hydrated="hydrated ? 'true' : undefined" class="flex flex-col gap-lg">
    <PageHeader title="Ledger">
      <template #actions>
        <Button size="lg" data-testid="add-record-button" @click="createDialogOpen = true">
          <Plus data-icon="inline-start" />
          Add record
        </Button>
      </template>
    </PageHeader>

    <div class="filter-bar">
      <MonthFilter
        :model-value="selectedMonth"
        :available-months="availableMonths"
        @update:model-value="onMonthChange"
      />
    </div>

    <div role="status" class="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center">
      <span v-if="showRecordProgress" class="flex items-center gap-sm rounded-full border bg-card px-4 py-2 shadow-sm motion-safe:motion-enter">
        <StatusIcon kind="data" class="size-5" />Opening record…
      </span>
    </div>
    <FilterResults :batch-key="JSON.stringify([selectedMonth, page, perPage])" :pending="loading" :has-results="records.length > 0" label="records">
      <template #loading>
        <ListSkeleton kind="ledger" data-testid="ledger-loading" />
      </template>

      <!-- Empty State -->
      <EmptyState
        v-if="!records || records.length === 0"
        :icon="Inbox"
        title="No records found"
        :description="
          selectedMonth
            ? 'No income records match the selected month filter.'
            : 'No income records have been recorded yet.'
        "
        test-id="ledger-empty"
      >
        <Button size="lg" data-testid="empty-add-record-button" @click="createDialogOpen = true">
          <Plus class="size-4" />
          Add record
        </Button>
      </EmptyState>

      <!-- Records Content -->
      <div v-else class="flex flex-col gap-lg">
        <!-- Quick Overview -->
        <div class="metric-grid" data-testid="ledger-overview">
          <StatCard
            label="Transactions"
            :icon="Receipt"
            :value="result.total"
            test-id="card-transactions"
          />

          <StatCard
            label="Total USD"
            :icon="DollarSign"
            :value="totals.totalUsd"
            currency="USD"
            copyable
            test-id="card-usd"
          />

          <StatCard
            v-if="totals.hasEur"
            label="Total EUR"
            :icon="Euro"
            :value="totals.totalEur"
            currency="EUR"
            copyable
            test-id="card-eur"
          />

          <StatCard
            label="Turnover GEL"
            :icon="Coins"
            :value="totals.totalGel"
            currency="GEL"
            copyable
            test-id="card-gel"
          />
        </div>

        <!-- Desktop Table -->
        <div class="hidden md:block" data-testid="desktop-ledger-table">
          <Table :records="records" @view="openView" @edit="openEdit" @delete="openDelete" />
        </div>

        <!-- Mobile Cards -->
        <div class="md:hidden" data-testid="mobile-ledger-cards">
          <CardList :records="records" @view="openView" @edit="openEdit" @delete="openDelete" />
        </div>
      </div>
    </FilterResults>

    <DataPagination
      v-if="records.length > 0"
      :result="result"
      label="records"
      @update:page="(value) => (page = value)"
      @update:per-page="(value) => (perPage = value)"
    />

    <CreateDialog v-model:open="createDialogOpen" @saved="() => refresh()" />

    <!-- Edit Dialog -->
    <EditDialog
      :handoff="handoff"
      v-model:open="editDialogOpen"
      :record="editingRecord"
      @updated="onRecordUpdated"
      @refresh="refresh"
    />

    <!-- Delete Dialog -->
    <DeleteDialog
      :handoff="handoff"
      v-model:open="deleteDialogOpen"
      :record="deletingRecord"
      @deleted="onRecordDeleted"
    />

    <!-- View Details Dialog -->
    <ViewDialog
      v-if="!editDialogOpen && !deleteDialogOpen"
      v-model:open="viewDialogOpen"
      :record="viewingRecord"
      @edit="openEditFromView"
      @delete="openDeleteFromView"
    />
  </div>
</template>
