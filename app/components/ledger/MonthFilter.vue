<script setup lang="ts">
import { computed } from 'vue'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ALL_MONTHS, MIN_MONTH, MIN_YEAR } from '#shared/utils/dates'

const props = defineProps<{
  modelValue?: string
  availableMonths?: string[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const currentYear = computed(() => {
  if (!props.modelValue) return 'all'
  const parts = props.modelValue.split('-')
  return parts[0] || 'all'
})

const currentMonth = computed(() => {
  if (!props.modelValue) return 'all'
  const parts = props.modelValue.split('-')
  return parts.length > 1 ? parts[1]! : 'all'
})

const availableYears = computed(() => {
  const set = new Set<string>()
  for (const m of props.availableMonths ?? []) {
    const y = m.slice(0, 4)
    if (Number(y) >= MIN_YEAR) set.add(y)
  }
  const nowYear = new Date().getUTCFullYear()
  const maxYear = Math.max(MIN_YEAR + 1, nowYear + 1)
  for (let y = MIN_YEAR; y <= maxYear; y++) {
    set.add(String(y))
  }
  return Array.from(set).sort()
})

const monthOptions = computed(() => {
  if (currentYear.value === 'all') return []
  if (Number(currentYear.value) === MIN_YEAR) {
    return ALL_MONTHS.filter((m) => Number(m.value) >= MIN_MONTH)
  }
  return ALL_MONTHS
})

function onYearChange(val: unknown) {
  const year = String(val ?? '')
  if (!year || year === 'all') {
    emit('update:modelValue', '')
    return
  }

  let month = currentMonth.value
  if (Number(year) === MIN_YEAR && month !== 'all' && Number(month) < MIN_MONTH) {
    month = 'all'
  }

  emit('update:modelValue', month === 'all' ? year : `${year}-${month}`)
}

function onMonthChange(val: unknown) {
  const month = String(val ?? '')
  if (!month || currentYear.value === 'all') return
  emit('update:modelValue', month === 'all' ? currentYear.value : `${currentYear.value}-${month}`)
}
</script>

<template>
  <div class="flex items-center gap-2">
    <!-- Month Select -->
    <Select
      :model-value="currentMonth"
      :disabled="currentYear === 'all'"
      @update:model-value="onMonthChange"
    >
      <SelectTrigger
        class="data-[size=default]:h-9 w-[140px]"
        :data-filtered="currentMonth !== 'all'"
        aria-label="Filter by month"
        data-testid="month-filter-trigger"
      >
        <SelectValue placeholder="All months" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="all">All months</SelectItem>
          <SelectItem v-for="opt in monthOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>

    <!-- Year Select -->
    <Select :model-value="currentYear" @update:model-value="onYearChange">
      <SelectTrigger
        class="data-[size=default]:h-9 w-[120px]"
        :data-filtered="currentYear !== 'all'"
        aria-label="Filter by year"
        data-testid="ledger-year-trigger"
      >
        <SelectValue placeholder="All years" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="all">All years</SelectItem>
          <SelectItem v-for="y in availableYears" :key="y" :value="y">
            {{ y }}
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  </div>
</template>
