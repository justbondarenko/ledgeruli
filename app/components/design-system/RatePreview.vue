<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { useTimeoutFn } from '@vueuse/core'
import { positiveDecimalSchema } from '#shared/schemas/record'
import { multiplyDecimals } from '#shared/utils/decimal'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const props = defineProps<{ amount: string | number; currency: string; date: string }>()
const mode = ref('record')
const state = ref<'idle' | 'pending' | 'ready' | 'failed'>('ready')
const rate = computed(() => (props.currency === 'EUR' ? '3.1782' : '2.7045'))
const converted = computed(() => {
  const amount = positiveDecimalSchema.safeParse(String(props.amount))
  return amount.success ? multiplyDecimals(amount.data, rate.value) : null
})

const { start, stop } = useTimeoutFn(
  () => {
    state.value = 'ready'
  },
  1200,
  { immediate: false },
)

function preview(next: 'idle' | 'pending' | 'failed') {
  stop()
  state.value = next
  if (next === 'pending') start()
}

watch([() => props.currency, () => props.date], () => preview('pending'))
</script>

<template>
  <div class="flex flex-col gap-md">
    <div class="flex flex-wrap items-center justify-between gap-sm">
      <ToggleGroup v-segment
        type="single"
        variant="outline"
        aria-label="Rate preview layout"
        :model-value="mode"
        @update:model-value="
          (value) => {
            if (value === 'record' || value === 'payment') mode = value
          }
        "
      >
        <ToggleGroupItem value="record">Record</ToggleGroupItem>
        <ToggleGroupItem value="payment">Mark paid</ToggleGroupItem>
      </ToggleGroup>
      <div class="flex flex-wrap gap-sm">
        <Button size="sm" variant="outline" @click="preview('idle')">Idle</Button>
        <Button size="sm" variant="outline" @click="preview('failed')">Unavailable</Button>
        <Button size="sm" @click="preview('pending')">Replay lookup</Button>
      </div>
    </div>
    <RateFeedback
      class="w-full max-w-[420px]"
      :currency="currency"
      :payment="mode === 'payment'"
      :rate="state === 'idle' ? null : rate"
      :converted="converted"
      :pending="state === 'pending'"
      :failed="state === 'failed'"
    />
    <p class="text-body-sm text-muted-foreground">
      Change the amount, currency or payment date above. Lookups use local sample rates and take 1.2 seconds.
    </p>
  </div>
</template>
