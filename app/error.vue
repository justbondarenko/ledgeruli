<script setup lang="ts">
import type { NuxtError } from '#app'
import { ArrowLeft } from '@lucide/vue'
import { Button } from '@/components/ui/button'

const props = defineProps<{ error: NuxtError }>()
const title = computed(() =>
  props.error.statusCode === 404 ? 'Page not found' : 'Couldn’t open this page',
)
useHead({ title: () => `${title.value} - Ledgeruli` })
</script>

<template>
  <main class="error-page">
    <img src="/ledgeruli.svg" width="40" height="40" alt="Ledgeruli" />
    <div>
      <span>{{ error.statusCode }}</span>
      <h1>{{ title }}</h1>
      <Button size="lg" @click="clearError({ redirect: homeLink.to })">
        <ArrowLeft />Back to {{ homeLink.label }}
      </Button>
    </div>
  </main>
</template>

<style scoped>
.error-page {
  min-height: 100svh;
  padding: clamp(24px, 6vw, 80px);
  background: radial-gradient(ellipse at 100% 100%, #25275a, transparent 60%), black;
  color: white;
}
.error-page > div {
  max-width: 650px;
  margin: 18vh auto 0;
}
.error-page span {
  font-size: 14px;
  color: #b4b7ff;
}
.error-page h1 {
  margin: 12px 0 28px;
  font-size: clamp(48px, 7vw, 88px);
  line-height: 1;
  font-weight: 500;
  letter-spacing: -0.055em;
}
.error-page button {
  background: white;
  color: black;
}
.error-page button:hover {
  background: #dcdce2;
}
</style>
