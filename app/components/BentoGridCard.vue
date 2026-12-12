<script setup lang="ts">
withDefaults(defineProps<{ cols?: 1 | 2 | 3 | 4; rows?: number }>(), {
  cols: 1,
  rows: 1,
})

const card = ref<HTMLElement>()
const entrance = inject<IntersectionObserver | null>('bentoEntrance', null)
onMounted(() => {
  const el = card.value
  if (!entrance || !el) return
  el.dataset.entrance = 'waiting'
  entrance.observe(el)
  onScopeDispose(() => entrance.unobserve(el))
})
</script>

<template>
  <div
    ref="card"
    class="bento-card"
    :style="{ '--card-cols': cols, '--card-rows': Math.max(1, Math.floor(rows)) }"
  >
    <slot />
  </div>
</template>

<style scoped>
/* The slotted panel owns its surface and stretches to fill the assigned area. */
.bento-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-column: span min(var(--card-cols), var(--bento-columns));
  grid-row: span var(--card-rows);
  min-width: 0;
}
@media screen and (prefers-reduced-motion: no-preference) {
  .bento-card[data-entrance='waiting'] {
    opacity: 0;
  }
  .bento-card[data-entrance='visible'] {
    animation: quiet-fade var(--motion-bento-duration) ease-out backwards;
    animation-delay: calc(var(--bento-order) * var(--motion-bento-stagger-duration));
  }
  .bento-card:focus-within {
    opacity: 1 !important;
  }
}
@container bento (width < 360px) {
  .bento-card {
    grid-row: auto;
  }
}
</style>
