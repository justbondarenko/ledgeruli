<script setup lang="ts">
// Iconify paths and motion sequences adapted to CSS for shared timing and reduced motion.
// Original authors, package versions and MIT notices are in public/status-icon-licenses.txt.
defineProps<{
  kind: 'button' | 'form' | 'data' | 'danger' | 'success'
  still?: boolean
}>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    :data-status-icon="kind"
    :class="{ animated: !still }"
  >
    <!-- svg-spinners:ring-resize -->
    <g v-if="kind === 'button'" class="ring">
      <circle
        cx="12"
        cy="12"
        r="9.5"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-width="3"
        stroke-dasharray="42 150"
      />
    </g>
    <!-- svg-spinners:3-dots-bounce -->
    <g v-else-if="kind === 'form'" class="dots">
      <circle cx="4" cy="12" r="3" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="20" cy="12" r="3" />
    </g>
    <!-- svg-spinners:blocks-shuffle-3 -->
    <g v-else-if="kind === 'data'" class="blocks">
      <rect x="1" y="1" width="10" height="10" rx="1" />
      <rect x="1" y="1" width="10" height="10" rx="1" transform="translate(0 12)" />
      <rect x="1" y="1" width="10" height="10" rx="1" transform="translate(12 12)" />
    </g>
    <g v-else fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
      <!-- line-md:alert-loop -->
      <template v-if="kind === 'danger'">
        <path class="outline-path" stroke-dasharray="60" d="M12 3l9 17h-18l9 -17Z" />
        <path class="alert-line" stroke-dasharray="6" d="M12 10v4" />
        <path class="alert-dot" stroke-dasharray="4" d="M12 17v0.01" />
      </template>
      <!-- line-md:confirm-circle -->
      <template v-else>
        <path class="outline-path" stroke-dasharray="60" d="M3 12c0 -4.97 4.03 -9 9 -9c4.97 0 9 4.03 9 9c0 4.97 -4.03 9 -9 9c-4.97 0 -9 -4.03 -9 -9Z" />
        <path class="check" stroke-dasharray="14" d="M8 12l3 3l5 -5" />
      </template>
    </g>
  </svg>
</template>

<style scoped>
svg {
  flex-shrink: 0;
  vertical-align: middle;
}

/* Static markup is the resting frame. No shared SVG IDs or document-wide clocks. */
@media screen and (prefers-reduced-motion: no-preference) {
  .animated .ring {
    transform-origin: center;
    animation: ring-turn calc(var(--motion-ring-duration) * 4 / 3) linear infinite;
  }
  .animated .ring circle {
    animation: ring-resize var(--motion-ring-duration) ease-in-out infinite;
  }
  .animated .dots circle {
    animation: dot-bounce var(--motion-dots-duration) linear infinite;
  }
  .animated .dots circle:nth-child(2) {
    animation-delay: calc(var(--motion-dots-duration) * 2 / 21);
  }
  .animated .dots circle:nth-child(3) {
    animation-delay: calc(var(--motion-dots-duration) * 4 / 21);
  }

  /* Three blocks follow the same twelve-step path, one corner apart. */
  .animated .blocks rect {
    animation: block-shuffle var(--motion-blocks-duration) linear infinite;
  }
  .animated .blocks rect:nth-child(2) {
    animation-delay: calc(var(--motion-blocks-duration) * -2 / 3);
  }
  .animated .blocks rect:nth-child(3) {
    animation-delay: calc(var(--motion-blocks-duration) / -3);
  }
  .animated .outline-path {
    --length: 60;
    animation: draw-path calc(var(--motion-confirm-duration) * 0.75) linear both;
  }
  .animated[data-status-icon='danger'] .outline-path {
    animation-duration: calc(var(--motion-alert-duration) / 5);
  }
  .animated .check {
    --length: 14;
    animation: draw-path calc(var(--motion-confirm-duration) * 0.25) linear
      calc(var(--motion-confirm-duration) * 0.75) both;
  }
  .animated .alert-line {
    --length: 6;
    --pulse-delay: var(--mark-delay);
  }
  .animated .alert-dot {
    --length: 4;
    --pulse-delay: calc(var(--motion-alert-duration) / 3);
  }
  .animated :is(.alert-line, .alert-dot) {
    --mark-delay: calc(var(--motion-alert-duration) * 7 / 30);
    animation:
      draw-path calc(var(--motion-alert-duration) / 15) linear var(--mark-delay) both,
      alert-pulse var(--motion-alert-duration) linear var(--pulse-delay) infinite;
  }
}
@keyframes ring-turn {
  to { transform: rotate(360deg); }
}
@keyframes ring-resize {
  0% { stroke-dasharray: 0 150; stroke-dashoffset: 0; }
  47.5% { stroke-dasharray: 42 150; stroke-dashoffset: -16; }
  95%, 100% { stroke-dasharray: 42 150; stroke-dashoffset: -59; }
}
@keyframes dot-bounce {
  0% { transform: translateY(0); animation-timing-function: cubic-bezier(.33,.66,.66,1); }
  28.5714% { transform: translateY(-6px); animation-timing-function: cubic-bezier(.33,0,.66,.33); }
  57.1429%, 100% { transform: translateY(0); }
}
@keyframes block-shuffle {
  0%, 83.3333%, 100% { transform: translate(0, 0); }
  8.3333%, 25% { transform: translate(12px, 0); }
  33.3333%, 50% { transform: translate(12px, 12px); }
  58.3333%, 75% { transform: translate(0, 12px); }
}
@keyframes draw-path {
  from { stroke-dashoffset: var(--length); }
  to { stroke-dashoffset: 0; }
}
@keyframes alert-pulse {
  0%, 30%, 100% { stroke-width: 2; }
  10%, 20% { stroke-width: 3; }
}
</style>
