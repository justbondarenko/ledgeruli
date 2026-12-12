<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { Inbox, Plus, RotateCcw } from '@lucide/vue'
import { showDeleteToast, showSuccessToast } from '@/lib/statusToast'
import type { LedgerRecord } from '#shared/schemas/record'
import { pageBounds } from '#shared/schemas/pagination'
import { pageCount } from '#shared/utils/pagination'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

function sample(index: number): LedgerRecord {
  const date = `2026-${index % 2 ? '10' : '09'}-${String((index % 28) + 1).padStart(2, '0')}`
  const timestamp = date + 'T00:00:00Z'
  return {
    id: 'sample-' + index,
    date,
    createdAt: timestamp,
    updatedAt: timestamp,
    currency: index % 2 ? 'USD' : 'EUR',
    amount: '100',
    rate: index % 2 ? '2.7' : '3.1',
    gelAmount: index % 2 ? '270' : '310',
    rateValidFrom: timestamp,
    invoiceId: null,
    invoiceNumber: null,
    attachments: [],
    notes: `${index % 3 ? 'Consulting' : 'Design'} · ${index + 1}`,
  }
}
function initialRecords() {
  return Array.from({ length: 12 }, (_, index) => sample(index))
}
const records = ref(initialRecords())
const page = ref(1)
const perPage = ref(10)
const query = ref('')
const period = ref('2026')
const layout = ref('Auto')
const matches = computed(() =>
  records.value.filter(
    (record) =>
      record.date.startsWith(period.value) &&
      record.notes?.toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)
watch([query, period, perPage], () => {
  page.value = 1
})
watch(matches, (items) => {
  page.value = Math.max(1, Math.min(page.value, pageCount(items.length, perPage.value)))
})
const result = computed(() => {
  const { limit, offset } = pageBounds({ page: page.value, perPage: perPage.value })
  return {
    items: matches.value.slice(offset, offset + limit),
    total: matches.value.length,
    page: page.value,
    perPage: perPage.value,
  }
})

// Only the gallery simulates latency. Real lists supply their own pending state.
const delay = ref('0')
const pending = ref(false)
const displayed = shallowRef(result.value)
watch([result, delay], ([next, ms], _, onCleanup) => {
  if (ms === '0') {
    displayed.value = next
    pending.value = false
    return
  }
  pending.value = true
  const timer = setTimeout(() => {
    displayed.value = next
    pending.value = false
  }, Number(ms))
  onCleanup(() => clearTimeout(timer))
})

function clearFilters() {
  query.value = ''
  period.value = '2026'
  page.value = 1
}
function reset() {
  records.value = initialRecords()
  clearFilters()
  perPage.value = 10
}
let nextId = 12
function add() {
  clearFilters()
  records.value.unshift(sample(nextId++))
}

const selected = ref<LedgerRecord | null>(null)
const viewing = ref(false)
const handoff = ref(false)
const confirming = ref(false)
const deleting = ref(false)
const notes = ref('')
function open(record: LedgerRecord, action: 'view' | 'edit' | 'delete') {
  handoff.value = viewing.value
  selected.value = record
  notes.value = record.notes ?? ''
  viewing.value = action === 'view'
  confirming.value = !viewing.value
  deleting.value = action === 'delete'
}
function save() {
  if (!selected.value) return
  if (deleting.value) records.value = records.value.filter((item) => item.id !== selected.value?.id)
  else selected.value.notes = notes.value.trim()
  confirming.value = false
  if (deleting.value) showDeleteToast('Sample removed')
  else showSuccessToast('Sample updated')
}
</script>

<template>
  <section aria-labelledby="s-lists" class="flex flex-col gap-base">
    <h2 id="s-lists" class="text-heading-md">Lists and pagination</h2>
    <p class="text-body-sm text-muted-foreground">
      These sample records stay on this page. Open a row or card, change a note, delete a record or
      search for “Design”.
    </p>
    <div class="flex flex-wrap items-center justify-between gap-md">
      <ToggleGroup v-segment
        type="single"
        variant="outline"
        aria-label="List layout"
        :model-value="layout"
        @update:model-value="
          (value) => {
            if (typeof value === 'string' && value) layout = value
          }
        "
      >
        <ToggleGroupItem v-for="name in ['Auto', 'Table', 'Cards']" :key="name" :value="name">{{
          name
        }}</ToggleGroupItem>
      </ToggleGroup>
      <div class="flex gap-sm">
        <Button size="sm" variant="outline" @click="reset"
          ><RotateCcw data-icon="inline-start" />Reset list</Button
        >
        <Button size="sm" @click="add"><Plus data-icon="inline-start" />Add sample</Button>
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-sm">
      <span class="text-body-sm text-muted-foreground">Sample response</span>
      <ToggleGroup v-segment
        type="single"
        variant="outline"
        aria-label="Sample response"
        :model-value="delay"
        @update:model-value="
          (value) => {
            if (typeof value === 'string' && value) delay = value
          }
        "
      >
        <ToggleGroupItem value="0">Instant</ToggleGroupItem>
        <ToggleGroupItem value="80">80 ms</ToggleGroupItem>
        <ToggleGroupItem value="1200">1.2 s</ToggleGroupItem>
      </ToggleGroup>
    </div>
    <div class="filter-bar">
      <SearchInput v-model="query" placeholder="Search sample notes" />
      <LedgerMonthFilter v-model="period" />
    </div>
    <FilterResults :batch-key="JSON.stringify([period, query, page, perPage])" :pending="pending" :has-results="displayed.items.length > 0" label="records">
      <template v-if="displayed.items.length">
        <LedgerTable
          v-if="layout !== 'Cards'"
          :class="{ 'hidden md:block': layout === 'Auto' }"
          :records="displayed.items"
          @view="open($event, 'view')"
          @edit="open($event, 'edit')"
          @delete="open($event, 'delete')"
        />
        <LedgerCardList
          v-if="layout !== 'Table'"
          :class="{ 'md:hidden': layout === 'Auto' }"
          :records="displayed.items"
          @view="open($event, 'view')"
          @edit="open($event, 'edit')"
          @delete="open($event, 'delete')"
        />
      </template>
      <EmptyState
        v-else
        :icon="Inbox"
        title="No sample records"
        description="Change the filters or restore the original list."
      >
        <Button variant="outline" @click="reset">Restore samples</Button>
      </EmptyState>
    </FilterResults>
    <DataPagination
      v-if="displayed.items.length"
      :result="displayed"
      label="records"
      @update:page="page = $event"
      @update:per-page="perPage = $event"
    />
    <RecordViewDialog
      v-if="!confirming"
      v-model:open="viewing"
      :record="selected"
      @edit="open($event, 'edit')"
      @delete="open($event, 'delete')"
    />
    <Dialog v-model:open="confirming">
      <DialogContent :data-record-handoff="handoff">
        <DialogHeader>
          <DangerTitle v-if="deleting" :pending="false">Delete sample?</DangerTitle>
          <DialogTitle v-else>Edit sample</DialogTitle>
          <DialogDescription>Only the sample list will change.</DialogDescription>
        </DialogHeader>
        <Field v-if="!deleting">
          <FieldLabel for="sample-note">Sample note</FieldLabel>
          <Input id="sample-note" v-model="notes" @keydown.enter="save" />
        </Field>
        <DialogFooter>
          <ActionButton action="cancel" label="Cancel" variant="outline" @click="confirming = false" />
          <ActionButton v-if="deleting" action="delete" label="Delete sample" variant="destructive" @click="save" />
          <Button v-else @click="save">Save note</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </section>
</template>
