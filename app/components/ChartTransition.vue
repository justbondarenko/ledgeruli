<script setup lang="ts">
defineProps<{ series: string }>()
const plot = ref<HTMLElement>()
const revealed = ref(false)
let observer: IntersectionObserver | undefined

// Each plot gets one entrance, even if the page loads well before it scrolls into view.
onMounted(() => {
  if (!plot.value || typeof IntersectionObserver === 'undefined') {
    revealed.value = true
    return
  }
  const threshold = 0.6
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.intersectionRatio >= threshold)) return
      revealed.value = true
      observer?.disconnect()
    },
    { threshold },
  )
  observer.observe(plot.value)
})
onScopeDispose(() => observer?.disconnect())

function retire(el: Element) {
  el.setAttribute('inert', '')
  el.setAttribute('aria-hidden', 'true')
}
</script>

<template>
  <div ref="plot" class="relative" :style="{ '--chart-play': revealed ? 'running' : 'paused' }">
    <Transition name="series" @before-leave="retire">
      <div :key="series"><slot /></div>
    </Transition>
  </div>
</template>

<style scoped>
.series-leave-active {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
@media screen and (prefers-reduced-motion: no-preference) {
  :deep([data-chart-grow]),
  :deep([data-chart-lift]) {
    animation: chart-grow var(--motion-chart-enter-duration) var(--ease-studio) backwards;
    animation-play-state: var(--chart-play);
    transform-origin: center bottom;
  }
  :deep([data-chart-lift]) {
    animation-name: chart-lift;
  }
  .series-enter-active { animation: series-in var(--motion-chart-duration) ease-out; }
  .series-leave-active { animation: quiet-fade var(--motion-exit) reverse both; }
}
@keyframes chart-grow {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}
@keyframes chart-lift {
  from { translate: 0 var(--chart-lift); }
  to { translate: 0 0; }
}
@keyframes series-in {
  from { opacity: 0; }
  30% { opacity: 0.22; }
  to { opacity: 1; }
}
</style>
