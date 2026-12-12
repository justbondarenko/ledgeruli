<script setup lang="ts">
const props = defineProps<{ pending: boolean }>()
const visible = useDelayedLoading(() => props.pending)
</script>

<template>
  <span role="status" class="sr-only">{{ visible ? 'Loading page…' : '' }}</span>
  <div v-if="visible" aria-hidden="true" class="route-progress motion-safe:motion-enter" data-print-hide />
</template>

<style scoped>
.route-progress {
  pointer-events: none;
  position: absolute;
  inset: 0 0 auto;
  z-index: 31;
  overflow: hidden;
  height: 3px;
  background: color-mix(in srgb, var(--cobalt) 12%, transparent);
}
.route-progress::after {
  content: '';
  display: block;
  background: var(--cobalt);
  height: 100%;
  border-radius: 999px;
}
@media (prefers-reduced-motion: no-preference) {
  .route-progress::after {
    width: 42%;
    animation: route-sweep var(--motion-skeleton-duration) ease-in-out infinite;
  }
}
@keyframes route-sweep {
  from { transform: translateX(-100%); }
  to { transform: translateX(240%); }
}
</style>
