<script setup lang="ts">
const props = defineProps<{
  currency: string
  rate: string | null
  converted: string | null
  pending: boolean
  failed: boolean
  payment?: boolean
}>()

const showDots = useDelayedLoading(() => props.pending)
// A refresh can retain the previous rate in the form. Never pair it with the new currency.
const ready = computed(() => !props.pending && !props.failed && !!props.rate)
const rateText = computed(() => {
  if (props.pending) return showDots.value ? 'Fetching rate…' : ''
  if (props.failed) return 'Rate unavailable'
  if (ready.value) return `1 ${props.currency} = ${props.rate} GEL`
  return ''
})
</script>

<template>
  <div
    class="rate-feedback min-w-0 text-muted-foreground tabular-nums"
    :class="payment ? 'rounded-md border bg-muted/50 p-base text-body-sm' : 'text-xs'"
  >
    <span role="status" class="sr-only">{{ rateText }}</span>
    <div
      :aria-busy="pending"
      class="rate-lines grid items-start gap-x-3 gap-y-1"
      :class="{ 'record-rate': !payment }"
    >
      <span data-testid="nbg-rate" aria-hidden="true" class="min-w-0">
        <span v-if="showDots" class="flex items-center gap-1.5 motion-safe:motion-enter">
          {{ rateText }} <StatusIcon kind="form" class="size-4 text-accent-foreground" />
        </span>
        <span v-else-if="failed && !pending" class="text-destructive motion-safe:motion-enter">
          {{ rateText }}
        </span>
        <span v-else-if="ready && rate">1 {{ currency }} = <AnimatedNumber :value="rate" /> GEL</span>
        <span v-else>Rate —</span>
      </span>
      <span v-if="payment" class="payment-result">
        <span v-if="ready && converted">
          <strong class="text-foreground"><MoneyValue :amount="converted" currency="GEL" motion="live" /></strong>
          will be recorded in the ledger.
        </span>
        <span v-else-if="failed && !pending" class="text-destructive">Try another date.</span>
        <span v-else-if="ready">Enter an amount to see the conversion.</span>
        <span v-else>Converted —</span>
      </span>
      <span v-else data-testid="converted-amount" class="record-result">
        Converted
        <span v-if="ready && converted" class="font-medium text-foreground">
          <AnimatedNumber :value="converted" live /> GEL
        </span>
        <span v-else>—</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.rate-feedback {
  container-type: inline-size;
  overflow-wrap: anywhere;
}
.rate-lines {
  line-height: 1.25rem;
}
@container (min-width: 22rem) {
  .record-rate {
    grid-template-columns: 1fr 1fr;
  }
  .record-result {
    text-align: end;
  }
}
@container (max-width: 20rem) {
  .payment-result {
    min-height: 2lh;
  }
}
</style>
