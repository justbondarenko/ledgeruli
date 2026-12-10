<script setup lang="ts">
type Stop = readonly [x: number, y: number, inner: number, outer: number, color: string]

// WXAXRXP30 in paint order, with 15% less transparency at each translucent color stop.
const layers: readonly (readonly [Stop, Stop])[] = [
  [
    [93, 93, 14.49, 72, '#000'],
    [7, 9, 2.39, 43.9, '#000'],
  ],
  [
    [26, 9, 0, 45, '#000'],
    [96, 93, 9, 54.81, '#000'],
  ],
  [
    [15, 79, 2.93, 22.39, 'hsl(257 91% 27% / .4475)'],
    [-2, 103, 3, 26.72, 'hsl(166 72% 60%)'],
  ],
  [
    [40, 104, 3.99, 47.58, 'hsl(212 100% 50% / .575)'],
    [33, 82, 2.39, 32.07, 'hsl(180 100% 50% / .371)'],
  ],
  [
    [0, 60, 2.39, 29.31, 'hsl(224 72% 36%)'],
    [37, 81, 4.41, 37.24, 'hsl(212 88% 26% / .643)'],
  ],
  [
    [92, 37, 2.93, 22.39, 'hsl(248 52% 24%)'],
    [54, 99, 3, 32.54, 'hsl(271 98% 53% / .4135)'],
  ],
  [
    [101, 16, 13.17, 31.75, 'hsl(212 100% 50% / .3115)'],
    [104, 43, 6, 42.5, 'hsl(262 100% 50% / .2775)'],
  ],
  [
    [90, 13, 1, 31, 'hsl(227 98% 53%)'],
    [104, -16, 5, 13.1, 'hsl(298 36% 23%)'],
  ],
  [
    [104, 56, 3.99, 13.1, 'hsl(166 71% 60% / .422)'],
    [97, 30, 2.39, 27.14, 'hsl(180 100% 50% / .2435)'],
  ],
  [
    [97, 19, 18.6, 31, 'hsl(219 83% 23% / .303)'],
    [78, 4, 5, 21.32, 'hsl(219 83% 23% / .6515)'],
  ],
]

function percentage(from: number, to: number) {
  if (from === to) return `${from}%`
  return `calc(${from}% + (${to}% - ${from}%) * var(--overview-mesh-phase, 0))`
}

const backgroundImage = layers
  .map(([[x, y, inner, outer, color], [endX, endY, endInner, endOuter, endColor]]) => {
    const center = `${percentage(x, endX)} ${percentage(y, endY)}`
    const fill =
      color === endColor
        ? color
        : `color-mix(in srgb, ${color}, ${endColor} calc(100% * var(--overview-mesh-phase, 0)))`
    return `radial-gradient(circle at ${center}, ${fill} ${percentage(inner, endInner)}, transparent ${percentage(outer, endOuter)})`
  })
  .join(', ')
</script>

<template>
  <div aria-hidden="true" class="overview-mesh" :style="{ backgroundImage }" />
</template>

<style scoped>
@property --overview-mesh-phase {
  syntax: '<number>';
  inherits: false;
  initial-value: 0;
}
.overview-mesh {
  position: absolute;
  inset: 0;
  z-index: -2;
  contain: strict;
  pointer-events: none;
  /* Darken the cyan behind the monthly figures without dimming the sculpture. */
  mask-image: linear-gradient(to bottom, black 35%, rgb(0 0 0 / 47%));
}
@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .overview-mesh {
    animation: overview-mesh-travel 12s linear infinite alternate;
  }
}
@keyframes overview-mesh-travel {
  to {
    --overview-mesh-phase: 1;
  }
}
@media print, (forced-colors: active) {
  .overview-mesh {
    display: none;
  }
}
</style>
