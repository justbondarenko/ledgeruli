<script setup lang="ts">
import { toast } from 'vue-sonner'
import { ArrowRight, PiggyBank } from '@lucide/vue'
import MoneyValue from '@/components/MoneyValue.vue'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/composables/useCopy'
import type { TaxReserve, TaxReserveState } from '#shared/schemas/analytics'
import { formatAmount } from '#shared/utils/currency'
import { formatPeriod } from '#shared/utils/dates'

const props = defineProps<{
  reserve: TaxReserve
}>()

const { copied, copy } = useCopy()

const STATE_LABELS: Record<TaxReserveState, string> = {
  overdue: 'Overdue',
  open: 'Due by 15th',
  upcoming: 'Opens on 5th',
  accruing: 'This month',
}

function copyTotal() {
  copy(formatAmount(props.reserve.totalReserveGel).replace(/,/g, ''))
    .catch(() => toast.error('Could not copy the tax reserve.'))
}
</script>

<template>
  <section class="reserve-card" data-testid="tax-reserve-card">
    <div class="reserve-head">
      <h2 class="reserve-heading">1% tax to pay RS.ge</h2>
      <CopyButton
        variant="ghost"
        size="icon-sm"
        label="Copy unpaid 1% tax in GEL"
        data-testid="copy-tax-reserve"
        @click="copyTotal"
        icon-only
        :copied="copied"
      />
    </div>

    <div class="reserve-summary">
      <div class="reserve-total-row">
        <span class="reserve-icon" aria-hidden="true">
          <PiggyBank :size="16" />
        </span>
        <div class="reserve-total" data-testid="tax-reserve-total">
          <MoneyValue motion="enter" :amount="reserve.totalReserveGel" currency="GEL" />
        </div>
      </div>

      <dl class="reserve-split">
        <div>
          <dt>Past unfiled months</dt>
          <dd data-testid="tax-reserve-closed">
            <MoneyValue motion="enter" :amount="reserve.unfiledClosedGel" currency="GEL" />
          </dd>
        </div>
        <div>
          <dt>This month so far</dt>
          <dd data-testid="tax-reserve-accruing">
            <MoneyValue motion="enter" :amount="reserve.accruingCurrentMonthGel" currency="GEL" />
          </dd>
        </div>
      </dl>
    </div>

    <div class="reserve-body">
      <h3 class="text-label-md font-medium text-muted-foreground">Months not filed yet</h3>
      <ul v-if="reserve.items.length > 0" class="divide-y divide-border" data-testid="tax-reserve-list">
        <li
          v-for="item in reserve.items"
          :key="item.period"
          class="flex items-center justify-between gap-3 py-2.5"
        >
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium">{{ formatPeriod(item.period) }}</span>
              <span class="reserve-pill" :data-state="item.state">
                {{ STATE_LABELS[item.state] }}
              </span>
            </div>
            <p class="text-label-md text-muted-foreground tabular-nums">
              1% of <MoneyValue :amount="item.turnoverGel" currency="GEL" />
            </p>
          </div>

          <div class="flex items-center gap-2">
            <span class="font-semibold tabular-nums">
              <MoneyValue :amount="item.taxDueGel" currency="GEL" />
            </span>
            <Button
              v-if="item.state !== 'accruing'"
              as-child
              variant="ghost"
              size="icon-sm"
              :aria-label="`Prepare ${formatPeriod(item.period)} declaration`"
            >
              <NuxtLink :to="{ path: '/declaration-assistant', query: { month: item.period } }">
                <ArrowRight :size="15" />
              </NuxtLink>
            </Button>
          </div>
        </li>
      </ul>
      <p v-else class="text-body-sm text-muted-foreground" data-testid="tax-reserve-empty">
        All past months are filed. Nothing owed right now.
      </p>
    </div>
  </section>
</template>

<style scoped>
.reserve-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 14px;
  padding: 24px;
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--card);
}
.reserve-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.reserve-heading {
  font-size: 20px;
  line-height: 1.2;
  font-weight: 520;
  letter-spacing: -0.035em;
}
.reserve-summary {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px;
  border-radius: 16px;
  background: var(--muted);
}
.reserve-total-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.reserve-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--border);
  color: var(--foreground);
}
.reserve-total {
  font-size: clamp(24px, 2.5vw, 34px);
  line-height: 1.05;
  font-weight: 540;
  letter-spacing: -0.05em;
}
.reserve-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
.reserve-split dt {
  font-size: 12px;
  color: var(--muted-foreground);
}
.reserve-split dd {
  margin-top: 2px;
  font-size: 15px;
  font-weight: 560;
}
.reserve-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 4px;
}
.reserve-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 560;
  background: var(--muted);
  color: var(--muted-foreground);
}
.reserve-pill[data-state='overdue'] {
  color: var(--destructive);
}
.reserve-pill[data-state='open'] {
  color: var(--warning);
}
</style>
