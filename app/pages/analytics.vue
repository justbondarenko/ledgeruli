<script setup lang="ts">
import { CircleAlert, Coins, DollarSign, Euro, Landmark, Receipt } from '@lucide/vue'
import { computed } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import StatCard from '@/components/StatCard.vue'
import FxRateTrendCard from '@/components/analytics/FxRateTrendCard.vue'
import MonthlyTurnoverChart from '@/components/analytics/MonthlyTurnoverChart.vue'
import TaxReserveCard from '@/components/analytics/TaxReserveCard.vue'
import ThresholdProgressCard from '@/components/analytics/ThresholdProgressCard.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type { AnalyticsResponse } from '#shared/schemas/analytics'

useHead({ title: 'Analytics' })

const route = useRoute()
const router = useRouter()

const yearQuery = computed(() => {
  const raw = route.query.year
  if (typeof raw !== 'string') return undefined
  const parsed = Number(raw)
  return Number.isInteger(parsed) ? parsed : undefined
})

const { data, status, error, refresh } = await useFetch<AnalyticsResponse>('/api/analytics', {
  query: computed(() => (yearQuery.value ? { year: yearQuery.value } : {})),
})

function onYearSelect(value: unknown) {
  const next = String(value ?? '')
  if (!next) return
  router.push({
    query: {
      ...route.query,
      year: next,
    },
  })
}
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <PageHeader title="Analytics" eyebrow="Limits & income">
      <template v-if="data && data.availableYears.length > 0" #actions>
        <Select :model-value="String(data.selectedYear)" @update:model-value="onYearSelect">
          <SelectTrigger
            class="w-[120px] data-[size=default]:h-9"
            aria-label="Select year"
            data-testid="analytics-year-select"
          >
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem
                v-for="year in data.availableYears"
                :key="year"
                :value="String(year)"
              >
                {{ year }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </template>
    </PageHeader>

    <div
      v-if="status === 'pending' && !data"
      class="grid gap-4 md:grid-cols-2"
      data-testid="analytics-loading"
    >
      <Skeleton class="h-48 w-full rounded-[20px]" />
      <Skeleton class="h-48 w-full rounded-[20px]" />
      <Skeleton class="h-64 w-full rounded-[20px] md:col-span-2" />
    </div>

    <Alert v-else-if="error" variant="destructive" data-testid="analytics-error">
      <CircleAlert />
      <AlertTitle>Could not load analytics</AlertTitle>
      <AlertDescription class="flex flex-col gap-sm">
        <span>Try loading your threshold and turnover metrics again.</span>
        <Button variant="outline" class="w-fit" @click="refresh()">Try again</Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="data">
      <div class="analytics-bento-row">
        <ThresholdProgressCard
          :title="`${data.selectedYear} 1% tax limit`"
          :threshold="data.thresholds.sbs500k"
          :window-label="`Jan – Dec ${data.selectedYear}`"
          featured
          warning-note="Getting close to ₾ 500,000 this year. Income above ₾ 500,000 is taxed at 3% instead of 1%."
          exceeded-note="Over ₾ 500,000 this year — income above this limit is taxed at 3%. Check in with your accountant."
          test-id="sbs-threshold-card"
        />

        <ThresholdProgressCard
          title="100k GEL VAT limit"
          :threshold="data.thresholds.vat100k"
          window-label="Last 12 months"
          featured
          warning-note="Getting close to ₾ 100,000 in the last 12 months. Message your accountant so your foreign client income stays exempt from Georgian VAT."
          exceeded-note="Reached ₾ 100,000 in the last 12 months. Message your accountant to confirm your VAT setup."
          test-id="vat-threshold-card"
        />
      </div>

      <div class="analytics-bento-row">
        <TaxReserveCard :reserve="data.taxReserve" />

        <section class="year-summary-panel" aria-labelledby="year-summary-heading">
          <h2 id="year-summary-heading" class="panel-heading">{{ data.selectedYear }} totals</h2>
          <div class="summary-bento-grid" data-testid="year-summary-grid">
            <StatCard
              label="Income (GEL)"
              :icon="Coins"
              :value="data.yearSummary.totalGel"
              currency="GEL"
              test-id="ytd-gel"
            />
            <StatCard
              label="1% tax"
              :icon="Landmark"
              :value="data.yearSummary.taxGel"
              currency="GEL"
              test-id="ytd-tax"
            />
            <StatCard
              label="Income (USD)"
              :icon="DollarSign"
              :value="data.yearSummary.totalUsd"
              currency="USD"
              test-id="ytd-usd"
            />
            <StatCard
              v-if="data.yearSummary.hasEur"
              label="Income (EUR)"
              :icon="Euro"
              :value="data.yearSummary.totalEur"
              currency="EUR"
              test-id="ytd-eur"
            />
            <StatCard
              label="Payments"
              :icon="Receipt"
              :value="data.yearSummary.transactionCount"
              test-id="ytd-count"
            />
          </div>
        </section>
      </div>

      <MonthlyTurnoverChart
        :rolling-months="data.rolling12m.months"
        :year-months="data.yearSummary.months"
        :selected-year="data.selectedYear"
      />

      <FxRateTrendCard :months="data.rolling12m.months" :fx="data.rolling12m.fx" />
    </template>
  </div>
</template>

<style scoped>
.analytics-bento-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 16px;
}
.year-summary-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--card);
}
.panel-heading {
  font-size: 20px;
  line-height: 1.2;
  font-weight: 520;
  letter-spacing: -0.035em;
}
.summary-bento-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 12px;
}
.summary-bento-grid > :deep(.metric:last-child:nth-child(odd)) {
  grid-column: 1 / -1;
}
.summary-bento-grid :deep(.metric-value) {
  font-size: clamp(20px, 9.5cqi, 28px);
}
@media (max-width: 980px) {
  .analytics-bento-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 480px) {
  .summary-bento-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
