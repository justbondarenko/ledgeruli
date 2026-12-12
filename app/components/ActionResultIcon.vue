<script lang="ts">
export type ResultAction = 'delete' | 'cancel' | 'send' | 'download'
</script>

<script setup lang="ts">
// @iconify-json/line-md 1.2.16. See public/status-icon-licenses.txt.
defineProps<{ action: ResultAction }>()
</script>

<template>
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :data-result="action"
  >
    <template v-if="action === 'delete'">
      <path style="--dash: 24" d="M12 20h5c.5 0 1-.5 1-1V5M12 20H7c-.5 0-1-.5-1-1V5" />
      <path style="--dash: 18; --start: .5; --length: .3" d="M4 5h16" />
      <path style="--dash: 10; --start: .8; --length: .2" d="M10 4h4M10 9v7M14 9v7" />
    </template>
    <template v-else-if="action === 'cancel'">
      <path
        style="--dash: 60; --length: .67"
        d="M5.64 5.64c3.51-3.51 9.21-3.51 12.73 0c3.51 3.51 3.51 9.21 0 12.73c-3.51 3.51-9.21 3.51-12.73 0c-3.51-3.51-3.51-9.21 0-12.73Z"
      />
      <path style="--dash: 20; --start: .67; --length: .33" d="M6 6l12 12" />
    </template>
    <template v-else-if="action === 'send'">
      <path style="--dash: 18; --length: .4" d="M21 5l-2.5 15M21 5 9 13.5" />
      <path style="--dash: 24; --length: .4" d="M21 5 2 12.5" />
      <path style="--dash: 14; --start: .4; --length: .3" d="M18.5 20 9 13.5" />
      <path style="--dash: 10; --start: .4; --length: .3" d="M2 12.5l7 1" />
      <path style="--dash: 8; --start: .7; --length: .3" d="M12 16l-3 3M9 13.5V19" />
    </template>
    <template v-else>
      <path
        style="--dash: 20; --length: .45"
        fill="currentColor"
        d="M12 4h2v6h2.5L12 14.5M12 4h-2v6H7.5l4.5 4.5"
      />
      <path style="--dash: 14; --start: .45; --length: .18" d="M6 19h12" />
    </template>
  </svg>
</template>

<style scoped>
svg {
  --draw: var(--motion-action-result-duration);
}
svg[data-result='cancel'] {
  --draw: min(var(--motion-panel-exit-duration), var(--motion-action-result-duration));
}
@media screen and (prefers-reduced-motion: no-preference) {
  path {
    stroke-dasharray: var(--dash);
    animation: draw calc(var(--draw) * var(--length, .5)) linear
      calc(var(--draw) * var(--start, 0)) backwards;
  }
  path[fill] {
    animation-name: draw, fill-arrow;
    animation-duration: calc(var(--draw) * .45), calc(var(--draw) * .37);
    animation-delay: 0s, calc(var(--draw) * .63);
  }
}
@keyframes draw {
  from { stroke-dashoffset: var(--dash); }
}
@keyframes fill-arrow {
  from { fill-opacity: 0; }
}
</style>
