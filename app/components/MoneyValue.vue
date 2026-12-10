<script setup lang="ts">
import { computed } from 'vue'
import { CURRENCY_SYMBOLS, formatAmount, formatCompactAmount } from '#shared/utils/currency'

const props = defineProps<{
  amount: string | number
  currency: string
  /** Abbreviate values with more than five integer digits. */
  compact?: boolean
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
    <span class="font-sans">{{ symbol }}</span
    >{{ ' ' }}<span class="tabular-nums">{{ formatted }}</span>
  </span>
</template>
