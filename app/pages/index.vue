<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { CalendarDays, Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
import DeclarationBanner from '@/components/DeclarationBanner.vue'
import MoneyValue from '@/components/MoneyValue.vue'
import OverviewMesh from '@/components/OverviewMesh.vue'
import ThresholdProgressCard from '@/components/analytics/ThresholdProgressCard.vue'
import CreateDialog from '@/components/record/CreateDialog.vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { AnalyticsResponse } from '#shared/schemas/analytics'
import type { LedgerRecord } from '#shared/schemas/record'
import { formatCalendarDate, formatPeriod } from '#shared/utils/dates'
import { multiplyDecimals } from '#shared/utils/decimal'

useHead({ title: homeLink.label })

const { reportMonth: month, filings, active } = useFilingCalendar()
const monthLabel = computed(() => formatPeriod(month.value))

// The records page includes totals for the entire month, even when only its first rows are shown.
const records = useFetch('/api/records', { query: { month, perPage: 10 } })
const analytics = useFetch<AnalyticsResponse>('/api/analytics')
const { data, status, error, refresh } = records
await Promise.all([records, analytics, filings.refresh({ dedupe: 'defer' })])
const recent = computed(() => data.value?.items.slice(0, 3) ?? [])
const sbsThreshold = computed(() => analytics.data.value?.thresholds.sbs500k)
const thresholdYear = computed(() => analytics.data.value?.selectedYear)

const metrics = computed(() => {
  const r = data.value?.totals
  if (!r) return []
  return [
    { key: 'usd', label: 'Turnover USD', value: r.totalUsd, currency: 'USD' },
    ...(r.hasEur && r.totalEur
      ? [{ key: 'eur', label: 'Turnover EUR', value: r.totalEur, currency: 'EUR' }]
      : []),
    { key: 'gel', label: 'Turnover GEL', value: r.totalGel, currency: 'GEL' },
    {
      key: 'tax',
      label: 'Tax due (1%)',
      value: multiplyDecimals(r.totalGel, '0.01'),
      currency: 'GEL',
    },
  ]
})

const createDialogOpen = ref(false)

async function onRecordSaved(record: LedgerRecord) {
  await Promise.all([
    refresh(),
    analytics.refresh(),
    record.date.slice(0, 7) === active.value?.period && refreshNuxtData('filing-reminder-amount'),
  ])
}
</script>

<template>
  <div class="overview">
    <DeclarationBanner>
      <section aria-labelledby="snapshot-title">
        <h2 id="snapshot-title" class="sr-only">Monthly snapshot</h2>
        <div class="snapshot-period">
          <CalendarDays :size="16" aria-hidden="true" />
          <time :datetime="month">{{ monthLabel }}</time>
        </div>
        <div v-if="error" class="snapshot-error motion-safe:motion-enter">
          <span role="alert">Could not load this month’s totals.</span>
          <RetryButton inline label="Try again" :pending="status === 'pending'" @retry="refresh()" />
        </div>
        <div
          v-else-if="status === 'pending' && !data"
          class="snapshot-grid"
          role="status"
          aria-label="Loading monthly totals"
          aria-busy="true"
        >
          <Skeleton
            v-for="i in 3"
            :key="i"
            aria-hidden="true"
            class="snapshot-skeleton"
            :class="{ 'snapshot-currency': i === 1 }"
          />
        </div>
        <dl v-else-if="data" class="snapshot-grid motion-safe:motion-enter" data-testid="overview-grid">
          <div
            v-for="metric in metrics"
            :key="metric.key"
            :class="{ 'snapshot-currency': metric.currency !== 'GEL' }"
            :data-testid="`tile-${metric.key}`"
          >
            <dt class="metric-label">{{ metric.label }}</dt>
            <dd data-testid="stat-card-value">
              <span class="metric-value">
                <MoneyValue motion="enter" :amount="metric.value" :currency="metric.currency" compact />
              </span>
            </dd>
          </div>
        </dl>
      </section>
    </DeclarationBanner>

    <BentoGrid>
      <BentoGridCard :cols="sbsThreshold ? 2 : 4">
        <section class="recent-records min-w-0" aria-labelledby="recent-records-title">
          <div class="recent-records-head">
            <h2 id="recent-records-title">Recent records</h2>
            <Button
              size="icon"
              class="size-10"
              title="Add record"
              data-testid="add-record-recent"
              @click="createDialogOpen = true"
            >
              <Plus class="size-5" aria-hidden="true" />
              <span class="sr-only">Add record</span>
            </Button>
          </div>
          <ol v-if="recent.length" class="divide-y divide-border">
            <MotionRows>
              <li
                v-for="record in recent"
                :key="record.id"
                v-row-change="JSON.stringify([record.notes, record.amount, record.updatedAt])"
              >
                <NuxtLink
                  :to="{ path: '/ledger', query: { month, record: record.id } }"
                  class="group flex items-center justify-between gap-base rounded-sm py-md"
                >
                  <div class="min-w-0">
                    <p
                      class="truncate font-medium underline-offset-4 group-hover:underline"
                      :title="record.invoiceNumber || record.notes || undefined"
                    >
                      {{ record.invoiceNumber || record.notes || 'Income record' }}
                    </p>
                    <time :datetime="record.date" class="text-label-md text-muted-foreground">{{
                      formatCalendarDate(record.date)
                    }}</time>
                  </div>
                  <div class="text-end tabular-nums">
                    <p class="font-semibold">
                      <MoneyValue :amount="record.gelAmount" currency="GEL" compact />
                    </p>
                    <p class="text-label-md text-muted-foreground">
                      <MoneyValue :amount="record.amount" :currency="record.currency" compact />
                    </p>
                  </div>
                </NuxtLink>
              </li>
            </MotionRows>
          </ol>
          <p
            v-else-if="status === 'success'"
            class="mt-sm text-body-sm text-muted-foreground motion-safe:motion-enter"
            data-testid="overview-empty-state"
          >
            No income recorded for {{ monthLabel }} yet.
          </p>
          <Button as-child variant="link" size="sm" class="recent-ledger-link">
            <NuxtLink :to="{ path: '/ledger', query: { month } }" data-testid="view-in-ledger">
              View ledger
            </NuxtLink>
          </Button>
        </section>
      </BentoGridCard>
      <BentoGridCard v-if="sbsThreshold" :cols="2">
        <ThresholdProgressCard
          class="overview-limit"
          :title="`${thresholdYear} 1% tax limit`"
          :threshold="sbsThreshold"
          :window-label="`Jan – Dec ${thresholdYear}`"
          :summary="sbsThreshold.severity === 'normal'"
          compact
          to="/analytics"
          test-id="home-sbs-threshold"
        >
          <template v-if="sbsThreshold.severity !== 'normal'" #background>
            <OverviewMesh />
          </template>
        </ThresholdProgressCard>
      </BentoGridCard>
    </BentoGrid>
    <CreateDialog v-model:open="createDialogOpen" @saved="onRecordSaved" />
  </div>
</template>

<style scoped>
.overview {
  display: grid;
  gap: clamp(24px, 2.5vw, 38px);
}
.snapshot-period {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #ebecf1;
  font-size: 15px;
  font-weight: 550;
}
.snapshot-period::after {
  content: '';
  flex: 1;
  height: 1px;
  margin-inline-start: 6px;
  background: rgb(255 255 255 / 20%);
}
.snapshot-grid {
  --column-gap: clamp(14px, 2vw, 28px);
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 16px var(--column-gap);
  margin-top: 15px;
}
.snapshot-grid > div {
  min-width: 0;
  position: relative;
}
.snapshot-grid dd {
  container-type: inline-size;
}
dl.snapshot-grid > :not(.snapshot-currency)::before {
  content: '';
  position: absolute;
  inset-block: 4px;
  inset-inline-start: calc(var(--column-gap) / -2);
  width: 1px;
  background: rgb(255 255 255 / 16%);
}
.snapshot-grid .metric-label {
  color: #c9cad6;
}
.snapshot-grid .metric-value {
  font-weight: 550;
}
.snapshot-currency .metric-value {
  color: #cdd0dd;
  font-weight: 450;
}
.snapshot-skeleton {
  height: 50px;
  background:
    linear-gradient(#ffffff26 0 0) left top / 45% 10px no-repeat,
    linear-gradient(#ffffff36 0 0) left bottom / 70% 24px no-repeat;
  border-radius: 0;
}
.snapshot-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 50px;
  margin-top: 15px;
  font-size: 14px;
}
.overview-limit {
  justify-content: center;
}
.recent-records {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 24px;
}
.recent-records-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 10px;
}
.recent-records h2 {
  font-size: 22px;
  line-height: 1.2;
  font-weight: 515;
  letter-spacing: -0.045em;
}
.recent-ledger-link {
  margin-top: 6px;
  padding-inline: 0;
}
@container overview (max-width: 590px) {
  .snapshot-grid {
    grid-auto-flow: row;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  dl.snapshot-grid > .snapshot-currency + div::before {
    content: none;
  }
  .snapshot-grid > .snapshot-currency:first-child:nth-last-child(3) {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    align-items: baseline;
  }
  .snapshot-currency:first-child:nth-last-child(3) .metric-value {
    margin: 0;
  }
}
</style>
