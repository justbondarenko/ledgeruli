<script setup lang="ts">
import { Coins, DollarSign, Euro, Landmark, Receipt } from '@lucide/vue'
import type { AnalyticsResponse } from '#shared/schemas/analytics'

defineProps<{ summary: Omit<AnalyticsResponse['yearSummary'], 'months'> }>()
</script>

<template>
  <section class="year-summary-panel" aria-labelledby="year-summary-heading">
    <h2 id="year-summary-heading" class="panel-heading">{{ summary.year }} totals</h2>
    <div class="summary-bento-grid" :class="{ 'with-eur': summary.hasEur }" data-testid="year-summary-grid">
      <StatCard
        label="Income (GEL)"
        :icon="Coins"
        :value="summary.totalGel"
        currency="GEL"
        test-id="ytd-gel"
      />
      <StatCard
        label="1% tax"
        :icon="Landmark"
        :value="summary.taxGel"
        currency="GEL"
        test-id="ytd-tax"
      />
      <StatCard
        label="Income (USD)"
        :icon="DollarSign"
        :value="summary.totalUsd"
        currency="USD"
        test-id="ytd-usd"
      />
      <StatCard
        v-if="summary.hasEur"
        label="Income (EUR)"
        :icon="Euro"
        :value="summary.totalEur"
        currency="EUR"
        test-id="ytd-eur"
      />
      <StatCard
        label="Payments"
        :icon="Receipt"
        :value="summary.transactionCount"
        test-id="ytd-count"
      />
    </div>
  </section>
</template>

<style scoped>
.year-summary-panel {
  container-type: inline-size;
  padding: clamp(16px, 2vw, 24px);
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--card);
}
.panel-heading {
  margin-bottom: 14px;
  font-size: 20px;
  line-height: 1.2;
  font-weight: 520;
  letter-spacing: -0.035em;
}
.summary-bento-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.summary-bento-grid :deep(.metric) {
  padding: clamp(14px, 2.2cqi, 24px);
}
.summary-bento-grid :deep(.metric-value) {
  font-size: clamp(16px, 13cqi, 28px);
}
@container (width < 320px) {
  .summary-bento-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@container (width >= 640px) {
  .summary-bento-grid:not(.with-eur) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@container (width >= 760px) {
  .summary-bento-grid.with-eur {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}
@container (width < 760px) {
  .with-eur > :last-child {
    grid-column: 1 / -1;
  }
}
</style>
