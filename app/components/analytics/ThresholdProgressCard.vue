<script setup lang="ts">
import { ArrowUpRight, CircleAlert, CircleCheck, TriangleAlert } from '@lucide/vue'
import { computed } from 'vue'
import { useNumberMotion } from '@/lib/numberMotion'
import { vRowChange } from '@/lib/rowChange'
import MoneyValue from '@/components/MoneyValue.vue'
import type { ThresholdStatus } from '#shared/schemas/analytics'
import { formatCalendarDate } from '#shared/utils/dates'

const props = withDefaults(
  defineProps<{
    title: string
    threshold: ThresholdStatus
    windowLabel?: string
    compact?: boolean
    summary?: boolean
    to?: string
    warningNote?: string
    exceededNote?: string
    testId?: string
  }>(),
  {
    windowLabel: undefined,
    compact: false,
    summary: false,
    to: undefined,
    warningNote: undefined,
    exceededNote: undefined,
    testId: undefined,
  },
)

const fillPercent = computed(() => {
  const numeric = Number(props.threshold.percentUsed)
  if (Number.isNaN(numeric) || numeric <= 0) return 0
  return Math.min(100, numeric)
})

const ariaValueNow = computed(() => {
  const numeric = Number(props.threshold.percentUsed)
  if (Number.isNaN(numeric) || numeric <= 0) return 0
  return Math.min(100, Math.round(numeric))
})

const statusMeta = computed(() => {
  if (props.threshold.severity === 'exceeded') {
    return { label: 'Over limit', icon: CircleAlert }
  }
  if (props.threshold.severity === 'warning') {
    return { label: 'Getting close', icon: TriangleAlert }
  }
  return { label: 'Under limit', icon: CircleCheck }
})

const activeNote = computed(() => {
  if (props.threshold.severity === 'exceeded') return props.exceededNote ?? props.warningNote
  if (props.threshold.severity === 'warning') return props.warningNote
  return undefined
})

const track = ref<HTMLElement>()
const revealed = ref(false)
const { onVisible, supported } = useNumberMotion()
onMounted(() => {
  if (!track.value) return
  const stop = onVisible(track.value, () => { revealed.value = true })
  if (stop) onScopeDispose(stop)
})

const resolvedWindow = computed(
  () =>
    props.windowLabel ??
    `${formatCalendarDate(props.threshold.windowStart)} – ${formatCalendarDate(props.threshold.windowEnd)}`,
)
</script>

<template>
  <section
    class="threshold-card"
    :class="{
      'is-compact': compact,
      'is-summary': summary,
      'is-featured': !compact || $slots.background,
      'has-mesh': $slots.background,
    }"
    :data-severity="threshold.severity"
    :data-testid="testId"
  >
    <slot name="background" />
    <div class="threshold-head">
      <div class="threshold-heading">
        <h2 class="threshold-title">{{ title }}</h2>
        <template v-if="!summary">
          <span class="threshold-window">{{ resolvedWindow }}</span>
          <span class="threshold-status" data-testid="threshold-status">
            <component :is="statusMeta.icon" :size="14" aria-hidden="true" />
            {{ statusMeta.label }}
          </span>
        </template>
      </div>
      <NuxtLink
        v-if="to"
        :to="to"
        class="threshold-link"
        :aria-label="`Open analytics from ${title}`"
        data-testid="threshold-analytics-link"
      >
        <span>Analytics</span>
        <ArrowUpRight :size="15" aria-hidden="true" />
      </NuxtLink>
    </div>

    <div class="threshold-figures">
      <div class="threshold-used" data-testid="threshold-used">
        <MoneyValue motion="enter" :amount="threshold.usedGel" currency="GEL" :compact="compact" />
        <span class="threshold-limit">
          {{ compact ? '/ ' : 'of ' }}
          <MoneyValue :amount="threshold.limitGel" currency="GEL" :compact="compact" />
        </span>
      </div>
      <span
        v-if="compact"
        v-row-change="String(threshold.percentUsed)"
        class="threshold-percent tabular-nums"
        data-testid="threshold-percent"
      >
        <AnimatedNumber :value="threshold.percentUsed" />%
      </span>
    </div>

    <div
      ref="track"
      class="threshold-track"
      :class="{ 'has-percent': !compact }"
      role="progressbar"
      :aria-label="title"
      :aria-valuenow="ariaValueNow"
      :aria-valuetext="`${threshold.percentUsed}%`"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div
        class="threshold-fill"
        :class="{ 'is-entering': supported && revealed, 'is-waiting': supported && !revealed }"
        :style="{ width: `${fillPercent}%` }"
      >
        <span
          v-if="!compact"
          class="track-percent tabular-nums"
          data-testid="threshold-percent"
          aria-hidden="true"
        >
          <AnimatedNumber :value="threshold.percentUsed" />%
        </span>
      </div>
    </div>

    <div v-if="!summary" class="threshold-foot">
      <p v-if="compact || threshold.severity !== 'exceeded' || !activeNote">
        <template v-if="compact">Left before limit: </template>
        <strong class="font-medium text-foreground tabular-nums" data-testid="threshold-remaining">
          <MoneyValue motion="enter" :amount="threshold.remainingGel" currency="GEL" />
        </strong>
        <template v-if="!compact"> remaining</template>
      </p>
      <p v-if="activeNote && !compact" data-testid="threshold-note">{{ activeNote }}</p>
    </div>
  </section>
</template>

<style scoped>
.threshold-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: clamp(16px, 2vw, 24px);
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--card);
}
.threshold-card.is-featured {
  border-color: transparent;
  background: linear-gradient(115deg, #2e3399, #494fdf);
  color: white;
}
.threshold-card.is-featured[data-severity='warning']:not(.has-mesh) {
  background: linear-gradient(115deg, #7c3f00, #a85800);
}
.threshold-card.is-featured[data-severity='exceeded']:not(.has-mesh) {
  background: linear-gradient(115deg, #841b2c, #b3263d);
}
.threshold-card.is-compact {
  padding: 24px;
}
.threshold-card.is-summary {
  gap: 8px;
  padding: 16px 20px;
}
.is-summary .threshold-title {
  font-size: 15px;
}
.is-summary .threshold-used {
  font-size: 17px;
  letter-spacing: -0.015em;
}
.is-summary .threshold-limit,
.is-summary .threshold-percent {
  font-size: 13px;
}
.is-summary .threshold-percent {
  padding: 0;
  background: transparent;
  color: var(--muted-foreground);
}
.is-summary .threshold-track {
  height: 4px;
}
.is-summary .threshold-fill {
  background: color-mix(in srgb, var(--cobalt) 55%, var(--muted-foreground));
}
.threshold-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.threshold-heading {
  display: grid;
  flex: 1;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 8px;
  font-size: 13px;
}
.threshold-window {
  grid-column: 1;
  color: var(--muted-foreground);
}
.threshold-status {
  grid-area: 1 / 2;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 560;
  background: rgb(255 255 255 / 14%);
}
.is-compact .threshold-heading {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: 12px;
}
.is-compact .threshold-title {
  order: 1;
  width: 100%;
}
.is-compact .threshold-status {
  padding: 0;
  background: transparent;
}
.threshold-title {
  font-size: 20px;
  line-height: 1.2;
  font-weight: 520;
  letter-spacing: -0.035em;
}
.threshold-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  font-size: 13px;
  font-weight: 520;
  color: var(--muted-foreground);
}
.threshold-link:hover {
  color: var(--foreground);
  text-decoration: underline;
  text-underline-offset: 4px;
}
.threshold-figures {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.threshold-used {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 6px;
  font-size: clamp(22px, 2.2vw, 30px);
  line-height: 1.1;
  font-weight: 540;
  letter-spacing: -0.045em;
}
.threshold-limit {
  white-space: nowrap;
  font-size: 15px;
  font-weight: 450;
  letter-spacing: -0.01em;
  color: var(--muted-foreground);
}
.threshold-percent {
  font-size: 14px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--muted);
  color: var(--foreground);
}
.threshold-track {
  height: 9px;
  width: 100%;
  overflow: hidden;
  border-radius: 999px;
  background: var(--muted);
}
.threshold-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--cobalt);
  transform-origin: left center;
  transition: width var(--motion-number-update-duration) var(--ease-studio), background-color var(--motion-control);
}
.threshold-track.has-percent {
  height: 22px;
  isolation: isolate;
  background: rgb(0 0 0 / 22%);
}
.has-percent .threshold-fill {
  position: relative;
  background: white;
}
/* Keep the percentage inside the track even when the fill is narrower than its label. */
.track-percent {
  position: absolute;
  inset: 0 auto 0 0;
  width: 100%;
  min-width: max-content;
  padding-inline: 10px;
  text-align: right;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 650;
  line-height: 22px;
  /* Invert the text over the white fill when a short bar crosses the label. */
  color: white;
  mix-blend-mode: difference;
}
@media screen and (prefers-reduced-motion: no-preference) {
  .threshold-fill.is-waiting { transform: scaleX(0); }
  .threshold-fill.is-entering {
    animation: reveal-fill var(--motion-number-enter-duration) var(--ease-studio);
  }
  /* Animate width so the label moves with the edge without scaling the text. */
  .has-percent .threshold-fill.is-waiting {
    transform: none;
    max-width: 0;
  }
  .has-percent .threshold-fill.is-entering {
    animation-name: grow-track;
  }
}
@keyframes grow-track {
  from { width: 0; }
}
@keyframes reveal-fill {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
.threshold-foot {
  display: grid;
  gap: 4px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--muted-foreground);
}

.is-featured .threshold-window,
.is-featured .threshold-limit,
.is-featured .threshold-foot {
  color: rgb(255 255 255 / 80%);
}
.is-featured .threshold-foot strong {
  color: white;
}

/* Home keeps its mesh when the annual limit needs attention. */
.threshold-card.has-mesh {
  --threshold-mesh-hue: 170deg;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: #231407;
}
.has-mesh .threshold-percent {
  background: rgb(255 255 255 / 18%);
  color: white;
}
.has-mesh .threshold-track {
  background: rgb(255 255 255 / 24%);
}
.has-mesh .threshold-fill {
  background: white;
}
.threshold-card.has-mesh[data-severity='exceeded'] {
  --threshold-mesh-hue: 130deg;
  background: #250c13;
}
.threshold-card.has-mesh :deep(.overview-mesh) {
  filter: hue-rotate(var(--threshold-mesh-hue));
  mask-image: none;
  opacity: 0.8;
}
.threshold-card.has-mesh .threshold-link {
  color: rgb(255 255 255 / 85%);
}
.threshold-card.has-mesh .threshold-link:hover {
  color: white;
}
</style>
