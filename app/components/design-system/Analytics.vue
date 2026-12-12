<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { RotateCcw } from '@lucide/vue'
import type {
  AnalyticsMonthBucket,
  ThresholdSeverity,
  ThresholdStatus,
} from '#shared/schemas/analytics'
import { addDecimals, multiplyDecimals } from '#shared/utils/decimal'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const replay = ref(0)
const gridReplay = ref(0)
const chartReplay = ref(0)
const includeEur = ref(true)
const level = ref<ThresholdSeverity | 'empty'>('normal')
const thresholds = {
  empty: { usedGel: '0', remainingGel: '500000', percentUsed: '0' },
  normal: { usedGel: '120000', remainingGel: '380000', percentUsed: '24' },
  warning: { usedGel: '425000', remainingGel: '75000', percentUsed: '85' },
  exceeded: { usedGel: '510000', remainingGel: '0', percentUsed: '102' },
}
const threshold = computed<ThresholdStatus>(() => ({
  ...thresholds[level.value],
  severity: level.value === 'empty' ? 'normal' : level.value,
  limitGel: '500000',
  windowStart: '2027-01-01',
  windowEnd: '2027-12-31',
}))

const vatThreshold: ThresholdStatus = {
  usedGel: '120000',
  remainingGel: '0',
  percentUsed: '120',
  severity: 'exceeded',
  limitGel: '100000',
  windowStart: '2026-09-01',
  windowEnd: '2027-08-31',
}

const months = Array.from({ length: 16 }, (_, index): AnalyticsMonthBucket => {
  const month = new Date(Date.UTC(2026, 8 + index, 1)).toISOString().slice(0, 7)
  const totalUsd = ['100', '600', '400', '800'][index % 4]!
  const totalEur = '100'
  const effectiveUsdRate = ['2.65', '2.70', '2.75', '2.70'][index % 4]!
  const effectiveEurRate = ['3.10', '3.05', '3.10', '3.15'][index % 4]!
  const totalGel = addDecimals(
    multiplyDecimals(totalUsd, effectiveUsdRate),
    multiplyDecimals(totalEur, effectiveEurRate),
  )
  return {
    month,
    totalUsd,
    totalEur,
    effectiveUsdRate,
    effectiveEurRate,
    totalGel,
    taxDueGel: multiplyDecimals(totalGel, '0.01'),
    filed: index < 10,
    transactionCount: 2,
  }
})
const rolling = months.slice(0, 12)
const year = months.slice(4)
const fx = {
  usd: { weightedAvgRate: '2.707895', minRate: '2.65', maxRate: '2.75', latestRate: '2.70' },
  eur: { weightedAvgRate: '3.10', minRate: '3.05', maxRate: '3.15', latestRate: '3.15' },
}
</script>

<template>
  <section aria-labelledby="s-analytics" class="flex flex-col gap-base">
    <h2 id="s-analytics" class="text-heading-md">Banners, totals and charts</h2>
    <p class="text-body-sm text-muted-foreground">
      Sample figures only. Chart links open the corresponding month in your ledger.
    </p>
    <FinancialHero
      :key="replay"
      title="September overview"
      heading="h3"
      artwork="/declaration-calendar.webp"
    >
      <template #context>Sample declaration</template>
      <template #actions>
        <Button variant="outline" @click="replay++"
          ><RotateCcw data-icon="inline-start" /> Replay banner</Button
        >
      </template>
    </FinancialHero>
    <ToggleGroup v-segment
      type="single"
      variant="outline"
      :model-value="level"
      aria-label="Threshold state"
      @update:model-value="
        (value) => {
          if (value === 'empty' || value === 'normal' || value === 'warning' || value === 'exceeded') level = value
        }
      "
    >
      <ToggleGroupItem v-for="(_, key) in thresholds" :key="key" :value="key" class="capitalize">{{
        key
      }}</ToggleGroupItem>
    </ToggleGroup>
    <div class="flex flex-wrap gap-sm">
      <Button variant="outline" @click="includeEur = !includeEur">
        {{ includeEur ? 'Hide EUR total' : 'Show EUR total' }}
      </Button>
      <Button variant="outline" @click="gridReplay++">
        <RotateCcw data-icon="inline-start" /> Replay grid
      </Button>
      <Button variant="outline" @click="chartReplay++">
        <RotateCcw data-icon="inline-start" /> Replay charts
      </Button>
    </div>
    <AnalyticsGrid :key="gridReplay">
      <template #annual-limit>
        <AnalyticsThresholdProgressCard
          title="Sample annual turnover"
          :threshold="threshold"
          window-label="Jan – Dec 2027"
          warning-note="Income above this limit is taxed at 3% instead of 1%."
          exceeded-note="Income above this limit is taxed at 3%. Check in with your accountant."
        />
      </template>
      <template #vat-limit>
        <AnalyticsThresholdProgressCard
          title="VAT limit"
          :threshold="vatThreshold"
          window-label="Last 12 months"
          exceeded-note="Message your accountant to confirm your VAT setup."
        />
      </template>
      <template #totals>
        <AnalyticsYearSummary
          :summary="{
            year: 2027,
            totalGel: '19155',
            taxGel: '191.55',
            totalUsd: '5700',
            totalEur: '1200',
            hasEur: includeEur,
            transactionCount: 24,
          }"
        />
      </template>
      <template #income>
        <AnalyticsMonthlyTurnoverChart
          :key="`income-${chartReplay}`"
          :rolling-months="rolling"
          :year-months="year"
          :selected-year="2027"
        />
      </template>
      <template #rates>
        <AnalyticsFxRateTrendCard :key="`fx-${chartReplay}`" :months="rolling" :fx="fx" />
      </template>
    </AnalyticsGrid>
    <DeclarationEntryValues
      period="2026-09"
      :field15="null"
      :fields="[{ number: '20', amount: '₾ 3,245.40', note: 'Sample amount' }]"
    />
  </section>
</template>
