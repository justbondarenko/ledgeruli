<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { ArrowUpRight } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import MoneyValue from '@/components/MoneyValue.vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { AnalyticsMonthBucket } from '#shared/schemas/analytics'
import { formatPeriod } from '#shared/utils/dates'
import { compareDecimals } from '#shared/utils/decimal'

const props = defineProps<{
  rollingMonths: AnalyticsMonthBucket[]
  yearMonths: AnalyticsMonthBucket[]
  selectedYear: number
}>()

const mode = ref<'rolling' | 'year'>('rolling')
const activeBuckets = computed(() =>
  mode.value === 'rolling' ? props.rollingMonths : props.yearMonths,
)

const maxGel = computed(() => {
  let highest = 0
  for (const bucket of activeBuckets.value) {
    const val = Number(bucket.totalGel)
    if (val > highest) highest = val
  }
  return highest
})

function defaultMonth(buckets: AnalyticsMonthBucket[]) {
  for (let i = buckets.length - 1; i >= 0; i--) {
    if (compareDecimals(buckets[i]!.totalGel, '0') > 0) return buckets[i]!.month
  }
  return buckets[buckets.length - 1]?.month ?? ''
}

const focusedMonth = ref(defaultMonth(activeBuckets.value))

watch(activeBuckets, (buckets) => {
  if (!buckets.some((b) => b.month === focusedMonth.value)) {
    focusedMonth.value = defaultMonth(buckets)
  }
})

const selectedBucket = computed(
  () =>
    activeBuckets.value.find((b) => b.month === focusedMonth.value) ??
    activeBuckets.value[activeBuckets.value.length - 1],
)

const shortMonthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' })
function shortMonthLabel(period: string) {
  return shortMonthFormat.format(new Date(`${period}-01T00:00:00Z`))
}

function barHeightPercent(totalGel: string) {
  if (maxGel.value <= 0) return 0
  const numeric = Number(totalGel)
  if (numeric <= 0) return 0
  return Math.max(6, Math.round((numeric / maxGel.value) * 100))
}

function onModeChange(next: unknown) {
  if (next === 'rolling' || next === 'year') mode.value = next
}
</script>

<template>
  <section class="chart-card" data-testid="monthly-turnover-chart">
    <div class="chart-head">
      <div>
        <h2 class="chart-title">Monthly income</h2>
      </div>
      <ToggleGroup v-segment
        type="single"
        :model-value="mode"
        aria-label="Chart range"
        class="chart-toggle"
        @update:model-value="onModeChange"
      >
        <ToggleGroupItem value="rolling" data-testid="chart-mode-rolling">
          Last 12 months
        </ToggleGroupItem>
        <ToggleGroupItem value="year" data-testid="chart-mode-year">
          {{ selectedYear }}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>

    <ChartTransition :series="`${mode}-${activeBuckets[0]?.month}`">
      <div
        class="bars-grid"
        role="listbox"
        aria-label="Monthly GEL turnover"
        data-testid="turnover-bars"
      >
        <button
          v-for="bucket in activeBuckets"
          :key="bucket.month"
          type="button"
          role="option"
          class="bar-column"
          :aria-selected="bucket.month === selectedBucket?.month"
          :aria-label="`${formatPeriod(bucket.month)}: GEL ${bucket.totalGel}`"
          :data-filed="bucket.filed"
          :data-empty="bucket.totalGel === '0'"
          :data-testid="`bar-${bucket.month}`"
          @click="focusedMonth = bucket.month"
          @mouseenter="focusedMonth = bucket.month"
          @focus="focusedMonth = bucket.month"
        >
          <span class="bar-frame">
            <span class="bar-well">
              <span
                class="bar-fill"
                data-chart-grow
                :style="{ height: `${barHeightPercent(bucket.totalGel)}%` }"
              />
            </span>
            <span class="bar-label">{{ shortMonthLabel(bucket.month) }}</span>
          </span>
        </button>
      </div>
    </ChartTransition>

    <div v-if="selectedBucket" class="bucket-detail" data-testid="selected-month-detail">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span :key="selectedBucket.month" class="font-medium motion-safe:motion-enter">{{ formatPeriod(selectedBucket.month) }}</span>
          <span class="filing-chip" :data-filed="selectedBucket.filed">
            {{ selectedBucket.filed ? 'Filed' : 'Unfiled' }}
          </span>
        </div>
        <NuxtLink
          :to="{ path: '/ledger', query: { month: selectedBucket.month } }"
          class="inline-flex items-center gap-1 text-label-md font-medium text-muted-foreground hover:text-foreground hover:underline"
        >
          <span><AnimatedNumber :value="selectedBucket.transactionCount" /> {{ selectedBucket.transactionCount === 1 ? 'record' : 'records' }}</span>
          <ArrowUpRight :size="14" aria-hidden="true" />
        </NuxtLink>
      </div>

      <dl class="bucket-metrics">
        <div>
          <dt>Income (GEL)</dt>
          <dd><MoneyValue motion="live" :amount="selectedBucket.totalGel" currency="GEL" /></dd>
        </div>
        <div>
          <dt>1% tax</dt>
          <dd><MoneyValue motion="live" :amount="selectedBucket.taxDueGel" currency="GEL" /></dd>
        </div>
        <div>
          <dt>USD</dt>
          <dd><MoneyValue motion="live" :amount="selectedBucket.totalUsd" currency="USD" /></dd>
        </div>
        <div v-if="selectedBucket.totalEur !== '0'">
          <dt>EUR</dt>
          <dd><MoneyValue motion="live" :amount="selectedBucket.totalEur" currency="EUR" /></dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<style scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--card);
}
.chart-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.chart-title {
  font-size: 20px;
  line-height: 1.2;
  font-weight: 520;
  letter-spacing: -0.035em;
}
.chart-toggle {
  padding: 3px;
  border-radius: 999px;
  background: var(--muted);
}
.chart-toggle :deep([data-slot='toggle-group-item']) {
  height: 32px;
  padding-inline: 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 540;
}
.bars-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: clamp(4px, 1vw, 12px);
  align-items: end;
}
.bar-column {
  container-type: inline-size;
  min-width: 0;
  display: grid;
  justify-items: center;
  padding: 0;
}
/* Keep the whole grid cell interactive while the highlight hugs the bar. */
.bar-frame {
  --bar-width: 36px;
  --bar-radius: 8px;
  --inset: clamp(2px, 50cqi - var(--bar-width) / 2, 6px);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  min-width: 0;
  max-width: calc(var(--bar-width) + 2 * var(--inset));
  gap: 6px;
  padding: var(--inset);
  border-radius: calc(var(--bar-radius) + var(--inset));
  transition: background-color var(--motion-control);
}
.bar-column:focus-visible {
  outline: none;
}
.bar-column:focus-visible .bar-frame {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}
.bar-column:is(:hover, :focus-visible, :active, [aria-selected='true']) .bar-frame {
  background: var(--muted);
}
.bar-well {
  display: flex;
  align-items: flex-end;
  width: 100%;
  height: 148px;
  border-radius: var(--bar-radius);
  background: color-mix(in srgb, var(--border) 45%, transparent);
  overflow: hidden;
}
.bar-fill {
  width: 100%;
  border-radius: var(--bar-radius) var(--bar-radius) 0 0;
  background: var(--cobalt);
  transition: height var(--motion-chart-duration) var(--ease-studio), background-color var(--motion-control);
}
.bar-column[data-filed='false']:not([data-empty='true']) .bar-fill {
  background: color-mix(in srgb, var(--cobalt) 62%, transparent);
  border-top: 2px solid var(--cobalt);
}
.bar-label {
  font-size: 11px;
  font-weight: 520;
  color: var(--muted-foreground);
  transition: color var(--motion-control);
}
.bar-column[aria-selected='true'] .bar-label {
  color: var(--foreground);
  font-weight: 620;
}
.bucket-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  border-radius: 14px;
  background: var(--muted);
}
.filing-chip {
  font-size: 11px;
  font-weight: 560;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--card);
  color: var(--muted-foreground);
}
.filing-chip[data-filed='true'] {
  color: var(--success);
}
.bucket-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 10px 16px;
}
.bucket-metrics dt {
  font-size: 12px;
  color: var(--muted-foreground);
}
.bucket-metrics dd {
  margin-top: 2px;
  font-size: 15px;
  font-weight: 560;
}
@media (max-width: 560px) {
  .bar-well {
    height: 116px;
  }
  .bar-label {
    font-size: 10px;
  }
}
</style>
