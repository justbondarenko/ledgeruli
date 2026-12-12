<script setup lang="ts">
defineProps<{ minRowHeight?: number }>()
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
