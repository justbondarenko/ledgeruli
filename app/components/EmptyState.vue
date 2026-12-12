<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  icon: Component
  title: string
  description?: string
  testId?: string
  error?: boolean
}>()
</script>

<template>
  <section class="empty-state motion-safe:motion-enter" :data-error="error" :data-testid="testId">
    <div class="empty-icon"><component :is="icon" class="size-6" aria-hidden="true" /></div>
    <div class="empty-copy" :role="error ? 'alert' : undefined">
      <h2>{{ title }}</h2>
      <p v-if="description">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="empty-actions"><slot /></div>
  </section>
</template>
