<script setup lang="ts">
import OverviewMesh from '@/components/OverviewMesh.vue'

defineProps<{ title: string; artwork: string; heading?: 'h1' | 'h3' }>()
</script>

<template>
  <header class="overview-hero">
    <OverviewMesh />
    <div class="hero-intro">
      <img class="hero-art" :src="artwork" width="640" height="640" alt="" fetchpriority="high" />
      <div class="hero-content">
        <div class="hero-filing-period"><slot name="context" /></div>
        <component :is="heading ?? 'h1'" class="hero-title" data-testid="filing-headline">
          <slot name="title">{{ title }}</slot>
        </component>
        <div v-if="$slots.details" class="hero-details"><slot name="details" /></div>
        <div class="hero-actions"><slot name="actions" /></div>
      </div>
    </div>
    <div class="hero-snapshot"><slot /></div>
  </header>
</template>

<style scoped>
.overview-hero {
  --hero-inset: clamp(20px, 3.3cqi, 48px);
  container: overview / inline-size;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: clamp(22px, 2.4vw, 28px);
  background: #000;
  color: white;
}
.hero-intro {
  position: relative;
  display: grid;
  align-items: center;
  min-height: clamp(198px, 17.5cqi, 256px);
}
.hero-art {
  position: absolute;
  z-index: -1;
  pointer-events: none;
  right: var(--hero-inset);
  top: 5%;
  width: 32%;
  height: 90%;
  object-fit: contain;
  animation: art-arrive var(--motion-art) both;
}
.hero-content {
  padding: clamp(22px, 2.8cqi, 38px) var(--hero-inset);
}
.hero-filing-period {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 10px;
  max-width: 65%;
  font-size: 13px;
  font-weight: 550;
  color: #d3d3db;
}
.hero-filing-period :slotted(time),
.hero-filing-period :slotted(.hero-status) {
  padding-inline-start: 10px;
  border-inline-start: 1px solid rgb(255 255 255 / 38%);
}
.overview-hero .hero-title {
  max-width: 64%;
  margin: 12px 0 22px;
  font-size: var(--hero-title-size, clamp(40px, 5.6cqi, 78px));
  font-weight: 510;
  letter-spacing: -0.065em;
  line-height: 0.98;
}
.hero-content:has(.hero-details) .hero-title {
  margin-bottom: 10px;
}
.hero-details {
  margin-bottom: 14px;
}
.hero-details :deep([data-slot='button']):hover {
  background: rgb(255 255 255 / 14%);
  color: white;
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
}
.hero-actions :deep([data-slot='button']) {
  background: white;
  color: black;
}
.hero-actions :deep([data-slot='button']):hover {
  background: #dddddf;
}
.hero-actions :deep([data-slot='button'][data-variant='outline']) {
  border-color: rgb(255 255 255 / 45%);
  background: rgb(0 0 0 / 22%);
  color: white;
}
.hero-actions :deep([data-slot='button'][data-variant='outline']):hover {
  background: rgb(255 255 255 / 15%);
}
.hero-actions :deep(.hero-period-select) {
  width: auto;
  min-height: 44px;
  border: 1px solid rgb(255 255 255 / 45%);
  border-radius: 999px;
  background: rgb(0 0 0 / 30%);
  color: white;
  font-size: 14px;
}
.hero-actions :deep(.hero-period-select svg) {
  color: currentColor;
}
.hero-actions :deep(a:not([data-slot='button'])) {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  font-size: 13px;
  font-weight: 520;
}
.hero-actions :deep(a:not([data-slot='button'])):hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.hero-snapshot {
  padding: 0 var(--hero-inset) clamp(22px, 2.3cqi, 34px);
}
@keyframes art-arrive {
  from {
    opacity: 0;
    transform: translate(8px, 5px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@container overview (max-width: 590px) {
  .hero-art {
    right: 2%;
    top: 6%;
    width: 32%;
    height: min(65%, 118px);
  }
  .hero-filing-period {
    flex-direction: column;
    align-items: start;
  }
  .hero-filing-period :slotted(time),
  .hero-filing-period :slotted(.hero-status) {
    border: 0;
    padding: 0;
  }
  .hero-actions {
    gap: 16px;
  }
  .hero-actions :deep([data-slot='button']) {
    min-height: 39px;
    padding-inline: 15px;
  }
}
</style>
