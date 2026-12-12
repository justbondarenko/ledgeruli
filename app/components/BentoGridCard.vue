<script setup lang="ts">
withDefaults(defineProps<{ cols?: 1 | 2 | 3 | 4; rows?: number }>(), {
  cols: 1,
  rows: 1,
})
</script>

<template>
  <div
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
@container bento (width < 360px) {
  .bento-card {
    grid-row: auto;
  }
}
</style>
