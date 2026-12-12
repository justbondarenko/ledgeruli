<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; loading: boolean }>()
</script>

<template>
  <span aria-hidden="true" class="action-icon grid size-4 place-items-center">
    <component :is="icon" class="size-full" :class="{ 'opacity-0': loading }" />
    <StatusIcon v-if="loading" kind="button" class="size-full motion-safe:motion-enter" />
  </span>
</template>

<style scoped>
.action-icon > svg {
  grid-area: 1 / 1;
}
@media (prefers-reduced-motion: no-preference) {
  .action-icon > svg {
    transition: opacity var(--motion-control);
  }
}
</style>
