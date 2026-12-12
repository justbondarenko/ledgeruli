<script setup lang="ts">
import { Check, Copy } from '@lucide/vue'
import type { Component } from 'vue'
import MoneyValue from '@/components/MoneyValue.vue'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/composables/useCopy'
import { formatAmount } from '#shared/utils/currency'

const props = withDefaults(
  defineProps<{
    label: string
    icon?: Component
    /** A plain figure, such as a count. Ignored when `currency` is set. */
    value?: string | number
    /** With `currency`, renders through MoneyValue instead of `value`. */
    currency?: string
    /** Abbreviate values with more than five integer digits. */
    compact?: boolean
    description?: string
    copyable?: boolean
    accent?: boolean
    testId?: string
  }>(),
  {
    icon: undefined,
    value: undefined,
    currency: undefined,
    compact: false,
    description: undefined,
    copyable: false,
    accent: false,
    testId: undefined,
  },
)

const { copied, copy } = useCopy()

// Always the exact figure, never the abbreviated one: it gets pasted into a
// declaration form.
function copyToClipboard() {
  copy(props.currency ? formatAmount(props.value ?? 0).replace(/,/g, '') : String(props.value))
}
</script>

<template>
  <article class="metric" :class="{ featured: accent }" :data-testid="testId">
    <div class="metric-top">
      <span v-if="icon" class="metric-icon"><component :is="icon" aria-hidden="true" /></span>
      <Button
        v-if="copyable"
        variant="ghost"
        size="icon-sm"
        :aria-label="`Copy exact ${label}`"
        data-testid="copy-button"
        @click="copyToClipboard"
      >
        <Check v-if="copied" /><Copy v-else />
      </Button>
    </div>
    <div class="metric-reading min-w-0">
      <h3 class="metric-label">{{ label }}</h3>
      <div class="metric-value" data-testid="stat-card-value">
        <MoneyValue v-if="currency" motion="enter" :amount="value ?? 0" :currency="currency" :compact="compact" />
        <AnimatedNumber v-else :value="value ?? ''" />
      </div>
    </div>
    <p v-if="description" class="text-body-sm">{{ description }}</p>
  </article>
</template>
