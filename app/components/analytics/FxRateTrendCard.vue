<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { ArrowUpRight } from '@lucide/vue'
import { useElementSize } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import MoneyValue from '@/components/MoneyValue.vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { AnalyticsMonthBucket, FxSummary } from '#shared/schemas/analytics'
import { formatPeriod } from '#shared/utils/dates'

const props = defineProps<{
  months: AnalyticsMonthBucket[]
  fx: {
    usd: FxSummary | null
    eur: FxSummary | null
  }
}>()

const availableCurrencies = computed(() => {
  const list: Array<{ code: 'USD' | 'EUR'; summary: FxSummary }> = []
  if (props.fx.usd) list.push({ code: 'USD', summary: props.fx.usd })
  if (props.fx.eur) list.push({ code: 'EUR', summary: props.fx.eur })
  return list
})

const selectedCurrency = ref<'USD' | 'EUR'>('USD')

watch(
  availableCurrencies,
  (list) => {
    if (list.length > 0 && !list.some((item) => item.code === selectedCurrency.value)) {
      selectedCurrency.value = list[0]!.code
    }
  },
  { immediate: true },
)

function onCurrencyChange(next: unknown) {
  if (next === 'USD' || next === 'EUR') selectedCurrency.value = next
}

const chartWrap = ref<HTMLElement | null>(null)
const { width: measuredWidth } = useElementSize(chartWrap)

const chartWidth = computed(() => Math.max(320, Math.round(measuredWidth.value || 680)))
const chartHeight = 196
const axisLeft = 66
const padRight = 24
const topY = 18
const bottomY = chartHeight - 34

const shortMonthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' })
function shortMonthLabel(period: string) {
  return shortMonthFormat.format(new Date(`${period}-01T00:00:00Z`))
}

function formatRate(rate: string | number) {
  const num = typeof rate === 'number' ? rate : Number(rate)
  return Number.isNaN(num)
    ? String(rate)
    : num.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })
}

interface PlottedPoint {
  month: string
  shortLabel: string
  rate: string
  amount: string
  transactionCount: number
  x: number
  y: number
}

const activeSeries = computed(() => {
  const code = selectedCurrency.value
  const summary = code === 'USD' ? props.fx.usd : props.fx.eur
  if (!summary) return null

  const raw: Array<{
    month: string
    rate: string
    value: number
    amount: string
    transactionCount: number
  }> = []

  for (const bucket of props.months) {
    const rate = code === 'USD' ? bucket.effectiveUsdRate : bucket.effectiveEurRate
    const amount = code === 'USD' ? bucket.totalUsd : bucket.totalEur
    if (rate !== null) {
      raw.push({
        month: bucket.month,
        rate,
        value: Number(rate),
        amount,
        transactionCount: bucket.transactionCount,
      })
    }
  }

  if (raw.length === 0) return null

  const values = raw.map((r) => r.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const mid = (min + max) / 2
  const halfSpan = Math.max((max - min) * 0.6, 0.03)
  const domainMin = mid - halfSpan
  const domainMax = mid + halfSpan
  const domainSpan = domainMax - domainMin

  const width = chartWidth.value
  const plotLeft = axisLeft + 24
  const plotRight = width - padRight - 16
  const plotWidth = Math.max(80, plotRight - plotLeft)
  const usableHeight = bottomY - topY

  const points: PlottedPoint[] = raw.map((item, idx) => {
    const x =
      raw.length === 1 ? plotLeft + plotWidth / 2 : plotLeft + (idx / (raw.length - 1)) * plotWidth
    const normalized = (item.value - domainMin) / domainSpan
    const y = bottomY - normalized * usableHeight
    return {
      month: item.month,
      shortLabel: shortMonthLabel(item.month),
      rate: item.rate,
      amount: item.amount,
      transactionCount: item.transactionCount,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    }
  })

  const yTicks = [
    { value: formatRate(domainMax), y: topY },
    { value: formatRate(mid), y: Math.round(((topY + bottomY) / 2) * 10) / 10 },
    { value: formatRate(domainMin), y: bottomY },
  ]

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ')
  const first = points[0]!
  const last = points[points.length - 1]!
  const areaPath =
    points.length > 1
      ? `M ${first.x},${bottomY} L ${points.map((p) => `${p.x},${p.y}`).join(' L ')} L ${last.x},${bottomY} Z`
      : ''

  return {
    code,
    summary,
    key: `${code}-${first.month}-${last.month}`,
    points,
    yTicks,
    polyline,
    areaPath,
  }
})

const focusedMonth = ref('')

watch(
  activeSeries,
  (series) => {
    if (!series) {
      focusedMonth.value = ''
      return
    }
    if (!series.points.some((p) => p.month === focusedMonth.value)) {
      focusedMonth.value = series.points[series.points.length - 1]!.month
    }
  },
  { immediate: true },
)

const selectedPoint = computed(() => {
  const series = activeSeries.value
  if (!series) return null
  return (
    series.points.find((p) => p.month === focusedMonth.value) ??
    series.points[series.points.length - 1] ??
    null
  )
})

function onSvgPointerMove(event: PointerEvent) {
  const series = activeSeries.value
  const svg = event.currentTarget as SVGSVGElement | null
  if (!series || !svg || series.points.length === 0) return

  const rect = svg.getBoundingClientRect()
  if (rect.width <= 0) return
  const pointerX = ((event.clientX - rect.left) / rect.width) * chartWidth.value

  let closest = series.points[0]!
  let minDist = Math.abs(pointerX - closest.x)
  for (const pt of series.points) {
    const dist = Math.abs(pointerX - pt.x)
    if (dist < minDist) {
      closest = pt
      minDist = dist
    }
  }
  focusedMonth.value = closest.month
}

function tooltipLeftPercent(x: number) {
  const pct = (x / chartWidth.value) * 100
  return Math.min(90, Math.max(12, pct))
}
</script>

<template>
  <section class="chart-card" data-testid="fx-trend-card">
    <div class="chart-head">
      <h2 class="chart-title">NBG exchange rates</h2>

      <ToggleGroup v-segment
        v-if="availableCurrencies.length > 1"
        type="single"
        :model-value="selectedCurrency"
        aria-label="Exchange rate currency"
        class="chart-toggle"
        @update:model-value="onCurrencyChange"
      >
        <ToggleGroupItem
          v-for="item in availableCurrencies"
          :key="item.code"
          :value="item.code"
          :data-testid="`fx-currency-${item.code.toLowerCase()}`"
        >
          <span>{{ item.code }}</span>
          <span class="sr-only" :data-testid="`fx-avg-${item.code.toLowerCase()}`">
            ₾ {{ formatRate(item.summary.weightedAvgRate) }}
          </span>
        </ToggleGroupItem>
      </ToggleGroup>
      <div
        v-else-if="availableCurrencies.length === 1"
        class="fx-single-pill"
        :data-testid="`fx-currency-${availableCurrencies[0]!.code.toLowerCase()}`"
      >
        {{ availableCurrencies[0]!.code }} → GEL
      </div>
    </div>

    <template v-if="activeSeries && selectedPoint">
      <div ref="chartWrap" class="fx-stage">
        <ChartTransition :series="activeSeries.key">
          <div
            data-chart-lift
            class="fx-tooltip tabular-nums"
            :style="{
              '--chart-lift': `${bottomY - selectedPoint.y}px`,
              left: `${tooltipLeftPercent(selectedPoint.x)}%`,
              top: `${Math.max(4, selectedPoint.y - 38)}px`,
            }"
            data-testid="fx-hover-tooltip"
          >
            <span class="text-muted-foreground">{{ selectedPoint.shortLabel }}</span>
            <strong>₾ {{ formatRate(selectedPoint.rate) }}</strong>
          </div>

          <svg
            class="fx-sparkline"
            :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
            role="listbox"
            :aria-label="`${activeSeries.code} to GEL monthly effective exchange rates`"
            data-testid="fx-line-chart"
            @pointermove="onSvgPointerMove"
          >
            <defs>
              <linearGradient :id="`fx-fill-${activeSeries.key}`" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="currentColor" stop-opacity="0.18" />
                <stop offset="100%" stop-color="currentColor" stop-opacity="0.01" />
              </linearGradient>
            </defs>

            <!-- Y-axis gridlines & tick labels -->
            <g class="fx-y-axis" data-testid="fx-y-axis">
              <line
                :x1="axisLeft"
                :y1="topY"
                :x2="axisLeft"
                :y2="bottomY"
                class="fx-axis-line"
              />
              <g v-for="tick in activeSeries.yTicks" :key="tick.y">
                <line
                  :x1="axisLeft"
                  :y1="tick.y"
                  :x2="chartWidth - padRight"
                  :y2="tick.y"
                  :class="tick.y === bottomY ? 'fx-axis-line' : 'fx-grid-line'"
                />
                <text
                  :x="axisLeft - 10"
                  :y="tick.y + 4"
                  text-anchor="end"
                  class="fx-tick-label"
                >
                  ₾ {{ tick.value }}
                </text>
              </g>
            </g>

            <!-- Area & trend line -->
            <g data-chart-grow :style="{ transformOrigin: `0 ${bottomY}px` }">
              <path
                v-if="activeSeries.areaPath"
                :d="activeSeries.areaPath"
                :fill="`url(#fx-fill-${activeSeries.key})`"
              />

              <polyline
                v-if="activeSeries.points.length > 1"
                fill="none"
                stroke="currentColor"
                vector-effect="non-scaling-stroke"
                stroke-width="2.25"
                stroke-linecap="round"
                stroke-linejoin="round"
                :points="activeSeries.polyline"
              />
            </g>

            <!-- Active crosshair lines -->
            <line
              :x1="selectedPoint.x"
              :y1="topY"
              :x2="selectedPoint.x"
              :y2="bottomY"
              class="fx-crosshair"
              data-testid="fx-crosshair"
            />
            <line
              data-chart-lift
              :style="{ '--chart-lift': `${bottomY - selectedPoint.y}px` }"
              :x1="axisLeft"
              :y1="selectedPoint.y"
              :x2="selectedPoint.x"
              :y2="selectedPoint.y"
              class="fx-crosshair"
            />

            <!-- X-axis ticks, labels, and interactive points -->
            <g
              v-for="pt in activeSeries.points"
              :key="pt.month"
              role="option"
              tabindex="0"
              class="fx-point-group"
              :aria-selected="pt.month === selectedPoint.month"
              :aria-label="`${formatPeriod(pt.month)}: GEL ${formatRate(pt.rate)}`"
              :data-testid="`fx-point-${pt.month}`"
              @mouseenter="focusedMonth = pt.month"
              @focus="focusedMonth = pt.month"
              @click="focusedMonth = pt.month"
            >
              <line
                :x1="pt.x"
                :y1="bottomY"
                :x2="pt.x"
                :y2="bottomY + 5"
                class="fx-axis-line"
              />
              <text
                :x="pt.x"
                :y="bottomY + 21"
                text-anchor="middle"
                class="fx-x-label"
                :data-active="pt.month === selectedPoint.month"
              >
                {{ pt.shortLabel }}
              </text>

              <g data-chart-lift :style="{ '--chart-lift': `${bottomY - pt.y}px` }">
                <!-- Generous invisible hover/click target -->
                <circle :cx="pt.x" :cy="pt.y" r="16" fill="transparent" />

                <circle
                  v-if="pt.month === selectedPoint.month"
                  :cx="pt.x"
                  :cy="pt.y"
                  r="9"
                  fill="currentColor"
                  fill-opacity="0.18"
                />
                <circle
                  :cx="pt.x"
                  :cy="pt.y"
                  :r="pt.month === selectedPoint.month ? 5.5 : 4"
                  fill="currentColor"
                  class="fx-dot"
                />
              </g>
            </g>
          </svg>
        </ChartTransition>
      </div>

      <!-- Matching MonthlyTurnoverChart detail bar -->
      <div class="bucket-detail" data-testid="fx-selected-detail">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span :key="selectedPoint.month" class="font-medium motion-safe:motion-enter">{{ formatPeriod(selectedPoint.month) }}</span>
            <span class="fx-pair-chip">{{ activeSeries.code }} → GEL</span>
          </div>
          <NuxtLink
            :to="{ path: '/ledger', query: { month: selectedPoint.month } }"
            class="inline-flex items-center gap-1 text-label-md font-medium text-muted-foreground hover:text-foreground hover:underline"
          >
            <span>
              <AnimatedNumber :value="selectedPoint.transactionCount" />
              {{ selectedPoint.transactionCount === 1 ? 'record' : 'records' }}
            </span>
            <ArrowUpRight :size="14" aria-hidden="true" />
          </NuxtLink>
        </div>

        <dl class="bucket-metrics">
          <div>
            <dt>Month’s rate</dt>
            <dd class="tabular-nums" data-testid="fx-selected-rate">
              ₾ <AnimatedNumber :value="formatRate(selectedPoint.rate)" live />
            </dd>
          </div>
          <div>
            <dt>{{ activeSeries.code }} received</dt>
            <dd>
              <MoneyValue motion="live" :amount="selectedPoint.amount" :currency="activeSeries.code" />
            </dd>
          </div>
          <div>
            <dt>12-month average</dt>
            <dd
              class="tabular-nums"
              :data-testid="
                availableCurrencies.length === 1
                  ? `fx-avg-${activeSeries.code.toLowerCase()}`
                  : undefined
              "
            >
              ₾ <AnimatedNumber :value="formatRate(activeSeries.summary.weightedAvgRate)" />
            </dd>
          </div>
          <div>
            <dt>Lowest – highest</dt>
            <dd class="tabular-nums">
              ₾ <AnimatedNumber :value="formatRate(activeSeries.summary.minRate)" /> – ₾
              <AnimatedNumber :value="formatRate(activeSeries.summary.maxRate)" />
            </dd>
          </div>
        </dl>
      </div>
    </template>

    <p v-else class="text-body-sm text-muted-foreground" data-testid="fx-empty">
      Add USD or EUR income to see your NBG exchange rates over time.
    </p>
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
.fx-single-pill,
.fx-pair-chip {
  font-size: 11px;
  font-weight: 560;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--card);
  color: var(--muted-foreground);
}
.fx-single-pill {
  font-size: 12px;
  padding: 5px 12px;
  background: var(--muted);
  color: var(--foreground);
}
.fx-stage {
  position: relative;
  width: 100%;
}
.fx-tooltip {
  position: absolute;
  z-index: 2;
  transform: translateX(-50%);
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--popover);
  color: var(--popover-foreground);
  font-size: 12px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 8%);
  white-space: nowrap;
}
.fx-sparkline {
  display: block;
  width: 100%;
  height: 196px;
  color: var(--cobalt);
  touch-action: pan-y;
}
.fx-axis-line {
  stroke: var(--border);
  stroke-width: 1;
}
.fx-grid-line {
  stroke: color-mix(in srgb, var(--border) 65%, transparent);
  stroke-width: 1;
  stroke-dasharray: 3 4;
}
.fx-crosshair {
  stroke: color-mix(in srgb, var(--cobalt) 45%, transparent);
  stroke-width: 1;
  stroke-dasharray: 3 3;
  pointer-events: none;
}
.fx-tick-label {
  fill: var(--muted-foreground);
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.fx-x-label {
  fill: var(--muted-foreground);
  font-size: 11px;
  font-weight: 520;
}
.fx-x-label[data-active='true'] {
  fill: var(--foreground);
  font-weight: 620;
}
.fx-point-group {
  cursor: pointer;
  outline: none;
}
.fx-point-group:focus-visible .fx-dot {
  stroke: var(--foreground);
  stroke-width: 3;
}
.fx-dot {
  transition: r var(--motion-control), stroke var(--motion-control);
  stroke: var(--card);
  stroke-width: 2;
}
.bucket-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  border-radius: 14px;
  background: var(--muted);
}
.bucket-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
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
</style>
