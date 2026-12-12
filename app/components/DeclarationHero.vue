<script setup lang="ts">
import FinancialHero from '@/components/FinancialHero.vue'
import MoneyValue from '@/components/MoneyValue.vue'
import type { DeclarationAssistantResult } from '#shared/schemas/declaration-assistant'
import type { MonthlyReport } from '#shared/schemas/report'
import { formatCalendarDate, formatPeriod } from '#shared/utils/dates'
import { addDecimals, decimalsEqual } from '#shared/utils/decimal'
import { deadlineCountdown, declarationWindow, WINDOW_OPENS_DAY } from '#shared/utils/declaration'

const props = defineProps<{
  context: string
  period: string
  review?: DeclarationAssistantResult | null
  reviewFailed?: boolean
  markedFiled?: boolean
}>()

const { today, filings } = useFilingCalendar()
const schedule = computed(() => declarationWindow(props.period))
const filingStatus = computed(() => {
  if (props.markedFiled || filings.data.value?.some((filing) => filing.period === props.period))
    return 'Marked as filed'
  return filings.data.value
    ? deadlineCountdown(today.value, schedule.value.deadline)
    : 'Filing schedule'
})

const {
  data: report,
  error,
  status,
  refresh,
} = useFetch<MonthlyReport>(() => `/api/reports/${props.period}`, { lazy: true })
const review = computed(() => (props.review?.month === props.period ? props.review : null))
const needsVerification = computed(
  () =>
    props.reviewFailed ||
    review.value?.verification.status === 'mismatch' ||
    review.value?.verification.status === 'unavailable',
)
const totals = computed(() => {
  if (needsVerification.value) return null
  if (review.value) {
    const turnover = { USD: '0', EUR: '0' }
    for (const { currency, amount } of review.value.records) {
      turnover[currency] = addDecimals(turnover[currency], amount)
    }
    return { ...review.value.totals, monthlyUsd: turnover.USD, monthlyEur: turnover.EUR }
  }
  if (report.value?.month !== props.period) return null
  return {
    monthlyUsd: report.value.totalUsd,
    monthlyEur: report.value.totalEur ?? '0',
    monthlyGel: report.value.totalGel,
    taxDueGel: report.value.taxDueGel,
  }
})
const hasUsd = computed(() => totals.value && !decimalsEqual(totals.value.monthlyUsd, '0'))
const hasEur = computed(() => totals.value && !decimalsEqual(totals.value.monthlyEur, '0'))
</script>

<template>
  <FinancialHero :title="`${formatPeriod(period)} return`" artwork="/declaration-calculator.webp">
    <template #context>
      <span>{{ context }}</span
      ><span class="hero-status"><AnimatedNumber :value="filingStatus" /></span>
    </template>
    <template #actions><slot /></template>
    <dl class="declaration-facts" aria-label="Declaration details">
      <div>
        <dt>Filing window · Tbilisi</dt>
        <dd>
          <time :datetime="schedule.opens">{{ WINDOW_OPENS_DAY }}</time
          >–<time :datetime="schedule.deadline">{{ formatCalendarDate(schedule.deadline) }}</time>
        </dd>
      </div>
      <div>
        <dt>Turnover</dt>
        <dd v-if="hasUsd || !hasEur">
          <MoneyValue motion="enter" v-if="totals" :amount="totals.monthlyUsd" currency="USD" /><span v-else
            >—</span
          >
        </dd>
        <dd v-if="totals && hasEur">
          <MoneyValue motion="enter" :amount="totals.monthlyEur" currency="EUR" />
        </dd>
      </div>
      <div>
        <dt>Turnover GEL</dt>
        <dd>
          <MoneyValue motion="enter" v-if="totals" :amount="totals.monthlyGel" currency="GEL" /><span v-else
            >—</span
          >
        </dd>
      </div>
      <div>
        <dt>{{ review && !needsVerification ? 'Tax due (1%)' : 'Estimated tax (1%)' }}</dt>
        <dd>
          <MoneyValue motion="enter" v-if="totals" :amount="totals.taxDueGel" currency="GEL" /><span v-else
            >—</span
          >
        </dd>
      </div>
    </dl>
    <p v-if="needsVerification" class="mt-sm text-body-sm" role="status">
      Verify the records to see the filing amounts.
    </p>
    <p
      v-else-if="error && !totals"
      class="mt-sm flex flex-wrap items-center gap-sm text-body-sm motion-safe:motion-enter"
    >
      <span role="alert">Could not load this return’s totals.</span>
      <RetryButton inline :pending="status === 'pending'" @retry="refresh()" />
    </p>
  </FinancialHero>
</template>

<style scoped>
.declaration-facts {
  display: grid;
  grid-auto-flow: column;
  grid-template-columns: minmax(0, 1.25fr);
  grid-auto-columns: minmax(0, 1fr);
  gap: 16px clamp(12px, 2cqi, 28px);
  border-top: 1px solid rgb(255 255 255 / 20%);
  padding-top: 16px;
}
.declaration-facts dt {
  color: #d3d3db;
  font-size: 13px;
}
.declaration-facts :deep(.whitespace-nowrap) {
  white-space: normal;
  overflow-wrap: anywhere;
}
.declaration-facts dd {
  margin-top: 4px;
  font-size: clamp(16px, 2.6cqi, 30px);
  font-weight: 550;
  line-height: 1.15;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}
@container overview (max-width: 590px) {
  .declaration-facts {
    grid-auto-flow: row;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
