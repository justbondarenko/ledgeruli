<script setup lang="ts">
import { toast } from 'vue-sonner'
import { computed, ref } from 'vue'
import FinancialHero from '@/components/FinancialHero.vue'
import MoneyValue from '@/components/MoneyValue.vue'
import { Button } from '@/components/ui/button'
import { showSuccessToast } from '@/lib/statusToast'
import { useCopy } from '@/composables/useCopy'
import type { MonthlyReport } from '#shared/schemas/report'
import { formatAmount } from '#shared/utils/currency'
import { formatCalendarDate, formatPeriod } from '#shared/utils/dates'
import { deadlineCountdown } from '#shared/utils/declaration'

const { today, active, returnToFile: filing, filings } = useFilingCalendar()
await filings

const status = computed(() => {
  const current = active.value
  return current && !current.filed && current.period === filing.value.period ? current : null
})
const period = computed(() => status.value?.period ?? null)
const headline = computed(() => {
  if (!filings.data.value) return 'Declaration calendar'
  if (status.value?.severity === 'muted') {
    const days = status.value.daysUntilOpen
    return `Opens in ${days} ${days === 1 ? 'day' : 'days'}`
  }
  return deadlineCountdown(today.value, filing.value.deadline)
})

// A nil month still needs a return, so fetch the report even when turnover is zero.
const { data: report } = await useAsyncData<{ month: string | null; taxDueGel: string | null }>(
  'filing-reminder-amount',
  () =>
    period.value
      ? $fetch<MonthlyReport>(`/api/reports/${period.value}`)
      : Promise.resolve({ month: null, taxDueGel: null }),
  { watch: [period] },
)
const taxDue = computed(() =>
  report.value?.month === period.value ? (report.value?.taxDueGel ?? null) : null,
)
const { copied, copy } = useCopy()
const saving = ref(false)

async function setFiled() {
  const current = status.value
  if (!current || current.severity === 'muted' || saving.value) return
  saving.value = true
  try {
    await $fetch(`/api/filings/${current.period}`, { method: 'PUT' })
    await filings.refresh()
    showSuccessToast(`${formatPeriod(current.period)} marked as filed.`)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <FinancialHero
    class="declaration-banner"
    :title="headline"
    artwork="/declaration-calendar.webp"
    :data-severity="status?.severity"
    data-testid="declaration-banner"
  >
    <template #context>
      <template v-if="filings.data.value">
        <span>{{ formatPeriod(filing.period) }} declaration</span>
        <time :datetime="filing.deadline">
          {{ status?.severity === 'overdue' ? 'Deadline was' : 'Submit by' }}
          {{ formatCalendarDate(filing.deadline) }}
        </time>
      </template>
      <span v-else>Financial overview</span>
    </template>

    <template v-if="taxDue !== null" #details>
      <div class="flex flex-wrap items-center gap-2 text-body-sm">
        <span class="return-tax-label">Tax for this return</span>
        <strong class="font-semibold tabular-nums" data-testid="declaration-amount">
          <MoneyValue motion="enter" :amount="taxDue" currency="GEL" />
        </strong>
        <CopyButton
          variant="ghost"
          size="icon-sm"
          label="Copy declaration tax"
          data-testid="declaration-copy"
          @click="copy(formatAmount(taxDue).replace(/,/g, '')).catch(() => toast.error('Could not copy the tax amount.'))"
          icon-only
          :copied="copied"
        />
      </div>
    </template>

    <template #actions>
      <template v-if="status">
        <Button as-child size="lg" data-testid="declaration-prepare">
          <NuxtLink :to="{ path: '/declaration-assistant', query: { month: status.period } }">
            {{ status.severity === 'muted' ? 'Review declaration' : 'Prepare declaration' }}
          </NuxtLink>
        </Button>
        <ActionButton
          v-if="status.severity !== 'muted'"
          variant="outline"
          size="lg"
          label="Mark as filed"
          :loading="saving"
          pending-label="Marking…"
          data-testid="declaration-mark"
          @click="setFiled"
        />
        <NuxtLink
          :to="{ path: '/ledger', query: { month: status.period } }"
          data-testid="declaration-view"
        >
          View filing records
        </NuxtLink>
      </template>
      <Button v-else-if="filings.data.value" as-child size="lg">
        <NuxtLink to="/declarations">View declarations</NuxtLink>
      </Button>
    </template>

    <slot />
  </FinancialHero>
</template>

<style scoped>
.declaration-banner {
  --hero-title-size: clamp(37px, 5.1cqi, 72px);
}
.return-tax-label {
  color: #d3d3db;
}
</style>
