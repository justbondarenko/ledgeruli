<script setup lang="ts">
defineProps<{
  label: string
  pendingLabel: string
  loading: boolean
  inlineRing?: boolean
}>()
</script>

<template>
  <span
    class="action-label"
    :class="{ 'inline-ring': inlineRing }"
    :data-idle="label"
    :data-pending="pendingLabel"
    aria-hidden="true"
  >
    <span class="inline-flex items-center gap-2">
      <StatusIcon v-if="inlineRing && loading" kind="button" class="size-4 motion-safe:motion-enter" />
      {{ loading ? pendingLabel : label }}
    </span>
  </span>
</template>

<style scoped>
/* Size to the wider state without adding hidden text to the button. */
.action-label {
  display: grid;
  place-items: center;
}
.action-label > span,
.action-label::before,
.action-label::after {
  grid-area: 1 / 1;
}
.action-label::before {
  content: attr(data-idle);
  visibility: hidden;
}
.action-label::after {
  content: attr(data-pending);
  visibility: hidden;
}
.inline-ring::after {
  padding-inline-start: 1.5rem;
}
</style>
