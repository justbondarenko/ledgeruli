<script setup lang="ts">
defineProps<{ series: string }>()
function retire(el: Element) {
  el.setAttribute('inert', '')
  el.setAttribute('aria-hidden', 'true')
}
</script>

<template>
  <div class="relative">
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
  .series-enter-active { animation: series-in var(--motion-chart-duration) ease-out; }
  .series-leave-active { animation: quiet-fade var(--motion-exit) reverse both; }
}
@keyframes series-in {
  from { opacity: 0; }
  30% { opacity: 0.22; }
  to { opacity: 1; }
}
</style>
