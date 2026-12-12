<script setup lang="ts">
// @iconify-json/line-md 1.2.16. See public/status-icon-licenses.txt.
defineProps<{ name: 'computer' | 'sunny' | 'moon-simple'; draw: boolean }>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    class="size-4"
    :class="{ drawing: draw }"
    :data-appearance-icon="name"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="2"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'computer'">
      <path class="stand" d="M12 21h5M12 21h-5M12 21v-4" />
      <path class="screen" d="M12 17h-9v-12h18v12Z" />
    </template>
    <template v-else-if="name === 'sunny'">
      <path
        class="sun"
        d="M12 7c2.76 0 5 2.24 5 5c0 2.76 -2.24 5 -5 5c-2.76 0 -5 -2.24 -5 -5c0 -2.76 2.24 -5 5 -5Z"
      />
      <path class="rays" d="M12 21v1M21 12h1M12 3v-1M3 12h-1" />
      <path
        class="rays diagonal"
        d="M18.5 18.5l0.5 0.5M18.5 5.5l0.5 -0.5M5.5 5.5l-0.5 -0.5M5.5 18.5l-0.5 0.5"
      />
    </template>
    <path
      v-else
      class="moon"
      d="M12 3c-4.97 0 -9 4.03 -9 9c0 4.97 4.03 9 9 9c3.53 0 6.59 -2.04 8.06 -5c0 0 -6.06 1.5 -9.06 -3c-3 -4.5 1 -10 1 -10Z"
    />
  </svg>
</template>

<style scoped>
/* Static paths are the complete resting frame, including on first paint. */
@media screen and (prefers-reduced-motion: no-preference) {
  .drawing :is(.stand, .screen, .sun, .moon) {
    --length: 62;
    stroke-dasharray: var(--length);
    animation: draw-line calc(var(--motion-theme-icon-duration) * 0.6) linear backwards;
  }
  .drawing .stand {
    --length: 8;
  }
  .drawing .sun {
    --length: 34;
  }
  .drawing :is(.stand, .sun) {
    animation-duration: calc(var(--motion-theme-icon-duration) * 0.4);
  }
  .drawing .screen {
    animation-delay: calc(var(--motion-theme-icon-duration) * 0.4);
  }
  .drawing .rays {
    transform-origin: center;
    animation: spread-rays calc(var(--motion-theme-icon-duration) * 0.2) linear
      calc(var(--motion-theme-icon-duration) * 0.5) backwards;
  }
  .drawing .diagonal {
    animation-delay: calc(var(--motion-theme-icon-duration) * 0.7);
  }
}
@keyframes draw-line {
  from { stroke-dashoffset: var(--length); }
  to { stroke-dashoffset: 0; }
}
@keyframes spread-rays {
  from { opacity: 0; transform: scale(0.77); }
  1% { opacity: 1; }
  to { transform: scale(1); }
}
</style>
