<script setup lang="ts">
const props = defineProps<{ minRowHeight?: number; skeleton?: boolean }>()

// Only stagger cards that enter together. A card reached by scrolling starts immediately.
const skipEntrance = props.skeleton || typeof IntersectionObserver === 'undefined' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
const entrance = skipEntrance
  ? null
  : new IntersectionObserver((entries, observer) => {
      let order = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        const card = entry.target as HTMLElement
        card.style.setProperty('--bento-order', String(Math.min(order, 4)))
        card.dataset.entrance = 'visible'
        order++
      }
    })

provide('bentoEntrance', entrance)
onScopeDispose(() => entrance?.disconnect())
</script>

<template>
  <div class="bento-container">
    <div class="bento-grid gap-4 md:gap-6" :style="{ '--row-min': (minRowHeight ?? 0) + 'px' }">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.bento-container {
  min-width: 0;
  container: bento / inline-size;
}
.bento-grid {
  --bento-columns: 4;
  display: grid;
  grid-template-columns: repeat(var(--bento-columns), minmax(0, 1fr));
  grid-auto-rows: minmax(var(--row-min), auto);
}
@container bento (width < 760px) {
  .bento-grid {
    --bento-columns: 2;
    grid-auto-rows: auto;
  }
}
@container bento (width < 360px) {
  .bento-grid {
    --bento-columns: 1;
  }
}
</style>
