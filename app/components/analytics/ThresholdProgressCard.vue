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
    featured?: boolean
    to?: string
    warningNote?: string
    exceededNote?: string
    testId?: string
  }>(),
  {
    windowLabel: undefined,
    compact: false,
    summary: false,
    featured: false,
    to: undefined,
    warningNote: undefined,
    exceededNote: undefined,
    testId: undefined,
  },
)

const inlinePercent = computed(() => props.featured && !props.compact)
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
      'is-featured': featured,
      'has-mesh': $slots.background,
    }"
    :data-severity="threshold.severity"
    :data-testid="testId"
  >
    <slot name="background" />
    <div class="threshold-head">
      <div class="min-w-0">
        <div v-if="!summary" class="threshold-eyebrow">
          <span>{{ resolvedWindow }}</span>
          <span class="threshold-status" data-testid="threshold-status">
            <component :is="statusMeta.icon" :size="14" aria-hidden="true" />
            {{ statusMeta.label }}
          </span>
        </div>
        <h2 class="threshold-title">{{ title }}</h2>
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
          / <MoneyValue :amount="threshold.limitGel" currency="GEL" :compact="compact" />
        </span>
      </div>
      <span
        v-if="!inlinePercent"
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
      :class="{ 'has-percent': inlinePercent }"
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
          v-if="inlinePercent"
          class="track-percent tabular-nums"
          data-testid="threshold-percent"
          aria-hidden="true"
        >
          <AnimatedNumber :value="threshold.percentUsed" />%
        </span>
      </div>
    </div>

    <div v-if="!summary" class="threshold-foot">
      <span class="text-label-md text-muted-foreground">
        Left before limit:
        <strong class="font-medium text-foreground tabular-nums" data-testid="threshold-remaining">
          <MoneyValue motion="enter" :amount="threshold.remainingGel" currency="GEL" />
        </strong>
      </span>
    </div>

    <p v-if="activeNote && !compact" class="threshold-note" data-testid="threshold-note">
      {{ activeNote }}
    </p>
  </section>
</template>

<style scoped>
.threshold-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 14px;
  padding: 24px;
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--card);
}
.threshold-card.is-compact {
  height: auto;
  gap: 12px;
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
.threshold-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  font-size: 12px;
  color: var(--muted-foreground);
  margin-bottom: 4px;
}
.threshold-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 560;
  color: var(--muted-foreground);
}
.threshold-card[data-severity='warning'] .threshold-status {
  color: var(--warning);
}
.threshold-card[data-severity='exceeded'] .threshold-status {
  color: var(--destructive);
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
  font-size: clamp(22px, 2.2vw, 30px);
  line-height: 1.1;
  font-weight: 540;
  letter-spacing: -0.045em;
}
.threshold-limit {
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
.threshold-card[data-severity='warning'] .threshold-percent {
  color: var(--warning);
}
.threshold-card[data-severity='exceeded'] .threshold-percent {
  color: var(--destructive);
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
.threshold-card.is-featured .threshold-track.has-percent {
  height: 24px;
  isolation: isolate;
  background: rgb(0 0 0 / 22%);
}
.has-percent .threshold-fill {
  position: relative;
}
/* Follow the fill edge, but always leave room for the label inside the track.
   The digits stay dark on white and light on the unfilled portion. */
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
  line-height: 24px;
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
.threshold-card[data-severity='warning'] .threshold-fill {
  background: var(--warning);
}
.threshold-card[data-severity='exceeded'] .threshold-fill {
  background: var(--destructive);
}
.threshold-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.threshold-note {
  margin-top: auto;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--muted);
  font-size: 13px;
  line-height: 1.45;
  color: var(--ink-soft);
}

/* Status-colorized hero variant for top-row threshold cards on /analytics */
.threshold-card.is-featured {
  border-color: transparent;
  background: linear-gradient(115deg, #2e3399, #494fdf);
  color: #fff;
}
.threshold-card.is-featured:not(.is-compact) {
  height: auto;
  gap: 8px;
  padding: 16px 20px;
}
/* Keep the progress tracks aligned when only one card has a warning. */
.threshold-card.is-featured:not(.is-compact) .threshold-foot {
  flex: 1;
}
.threshold-card.is-featured[data-severity='warning'] {
  background: linear-gradient(115deg, #7c3f00, #a85800);
}
.threshold-card.is-featured[data-severity='exceeded'] {
  background: linear-gradient(115deg, #841b2c, #b3263d);
}
.threshold-card.is-featured .threshold-eyebrow,
.threshold-card.is-featured .threshold-limit,
.threshold-card.is-featured .threshold-foot > span {
  color: rgb(255 255 255 / 80%);
}
.threshold-card.is-featured .threshold-status,
.threshold-card.is-featured .threshold-foot strong {
  color: #fff;
}
.threshold-card.is-featured .threshold-percent {
  background: rgb(255 255 255 / 18%);
  color: #fff;
}
.threshold-card.is-featured .threshold-track {
  background: rgb(255 255 255 / 24%);
}
.threshold-card.is-featured .threshold-fill {
  background: #fff;
}
.threshold-card.is-featured .threshold-note {
  margin-top: 0;
  padding: 8px 12px;
  background: rgb(0 0 0 / 20%);
  color: rgb(255 255 255 / 94%);
}
.threshold-card.has-mesh {
  --threshold-mesh-hue: 170deg;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: #231407;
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
