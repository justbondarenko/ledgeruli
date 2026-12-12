<script setup lang="ts">
import NumberFlow from '@number-flow/vue'
import { numberParts, useNumberMotion } from '@/lib/numberMotion'

const props = defineProps<{ value: string | number; live?: boolean }>()
const { supported, onVisible, entry, update } = useNumberMotion()
const parts = computed(() => numberParts(String(props.value)))
const root = ref<HTMLElement>()
const phase = ref<'waiting' | 'zero' | 'enter' | 'live'>('waiting')
const timing = computed(() => (props.live || phase.value === 'live' ? update.value : entry.value))

watch(
  [root, supported],
  ([element, enabled], _, onCleanup) => {
    if (!element || !enabled || phase.value !== 'waiting') return
    const stop = onVisible(element, () => {
      // Mount the wheels at zero first. No timers or intermediate monetary values.
      phase.value = 'zero'
      nextTick(() => {
        phase.value = 'enter'
      })
    })
    if (stop) onCleanup(stop)
  },
  { flush: 'post' },
)
watch(
  () => props.value,
  () => {
    if (phase.value === 'enter') phase.value = 'live'
  },
)
</script>

<template>
  <span ref="root" class="animated-number">
    <template v-for="(part, index) in parts" :key="index">
      <span v-if="part.value !== undefined && supported" class="number-slot">
        <span class="number-text">{{ part.text }}</span>
        <span v-if="phase === 'waiting'" class="number-start" aria-hidden="true" />
        <NumberFlow
          v-else
          class="number-wheels"
          aria-hidden="true"
          locales="en-US"
          :value="phase === 'zero' ? 0 : part.value"
          :format="part.format"
          :transform-timing="timing"
          :spin-timing="timing"
          :opacity-timing="{ duration: Math.min(timing.duration, 140), easing: 'ease-out' }"
          :trend="phase === 'live' ? 0 : 1"
        />
      </span>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>

<style scoped>
.animated-number {
  font-variant-numeric: tabular-nums;
}
.number-slot {
  position: relative;
  display: inline-block;
  white-space: nowrap;
  font-kerning: none;
}
.number-wheels,
.number-start {
  display: none;
}
@media screen and (prefers-reduced-motion: no-preference) {
  /* The selectable final text sets the width, even while the wheels still read zero. */
  .number-slot:has(> .number-wheels:defined, > .number-start) > .number-text {
    color: transparent;
  }
  .number-text::selection {
    background: color-mix(in srgb, var(--ring) 24%, transparent);
  }
  .number-start::after {
    content: '0';
  }
  .number-wheels,
  .number-start {
    display: inline-block;
    position: absolute;
    top: 50%;
    right: 0;
    translate: 0 -50%;
    pointer-events: none;
    user-select: none;
    --number-flow-mask-height: 0.22em;
    --number-flow-mask-width: 0.24em;
  }
}
</style>
