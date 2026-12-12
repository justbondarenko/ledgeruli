<script setup lang="ts">
import { computed } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import FxRateTrendCard from '@/components/analytics/FxRateTrendCard.vue'
import MonthlyTurnoverChart from '@/components/analytics/MonthlyTurnoverChart.vue'
import ThresholdProgressCard from '@/components/analytics/ThresholdProgressCard.vue'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
    <PageHeader title="Analytics" class="analytics-heading">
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

    <RetryPanel
      v-if="error"
      title="Could not load analytics"
      description="Try loading your threshold and turnover metrics again."
      :pending="status === 'pending'"
      data-testid="analytics-error"
      @retry="refresh()"
    />

    <LoadingSection
      v-else-if="status === 'pending' && !data"
      section
      path="/analytics"
      label="Loading analytics…"
      data-testid="analytics-loading"
    />

    <AnalyticsGrid
      v-else-if="data"
      class="motion-safe:motion-enter"
      :empty-rates="!data.rolling12m.fx.usd && !data.rolling12m.fx.eur"
    >
      <template #annual-limit>
        <ThresholdProgressCard
          :title="`${data.selectedYear} 1% tax limit`"
          :threshold="data.thresholds.sbs500k"
          :window-label="`Jan – Dec ${data.selectedYear}`"
          featured
          warning-note="Getting close to ₾ 500,000 this year. Income above ₾ 500,000 is taxed at 3% instead of 1%."
          exceeded-note="Over ₾ 500,000 this year — income above this limit is taxed at 3%. Check in with your accountant."
          test-id="sbs-threshold-card"
        />
      </template>
      <template #vat-limit>
        <ThresholdProgressCard
          title="100k GEL VAT limit"
          :threshold="data.thresholds.vat100k"
          window-label="Last 12 months"
          featured
          warning-note="Getting close to ₾ 100,000 in the last 12 months. Message your accountant so your foreign client income stays exempt from Georgian VAT."
          exceeded-note="Reached ₾ 100,000 in the last 12 months. Message your accountant to confirm your VAT setup."
          test-id="vat-threshold-card"
        />
      </template>
      <template #totals>
        <AnalyticsYearSummary :summary="data.yearSummary" />
      </template>
      <template #income>
        <MonthlyTurnoverChart
          :rolling-months="data.rolling12m.months"
          :year-months="data.yearSummary.months"
          :selected-year="data.selectedYear"
        />
      </template>
      <template #rates>
        <FxRateTrendCard :months="data.rolling12m.months" :fx="data.rolling12m.fx" />
      </template>
    </AnalyticsGrid>
  </div>
</template>

<style scoped>
.analytics-heading {
  padding-bottom: 12px;
}
</style>
