<script setup lang="ts">
import { computed } from 'vue'
import { CURRENCY_SYMBOLS, formatAmount, formatCompactAmount } from '#shared/utils/currency'

const props = defineProps<{
  amount: string | number
  currency: string
  /** Abbreviate values with more than five integer digits. */
  compact?: boolean
  /** Opt in only for prominent figures and live calculations. Rows stay static. */
  motion?: 'enter' | 'live'
}>()

const symbol = computed(() => CURRENCY_SYMBOLS[props.currency] || props.currency)
const formatted = computed(() =>
  props.compact ? formatCompactAmount(props.amount) : formatAmount(props.amount),
)
</script>

<template>
  <!-- Vue condenses whitespace between elements away, so the separator is an
       explicit interpolation: the text still reads "$ 100.00" when copied. -->
  <span class="whitespace-nowrap">
    <span class="currency-symbol font-sans">{{ symbol }}</span
    >{{ ' ' }}<AnimatedNumber v-if="motion" :value="formatted" :live="motion === 'live'" />
    <span v-else class="tabular-nums">{{ formatted }}</span>
  </span>
</template>
