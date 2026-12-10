<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; title: string; description?: string; testId?: string }>()
</script>

<template>
  <section class="empty-state" :data-testid="testId">
    <div class="empty-icon"><component :is="icon" class="size-6" aria-hidden="true" /></div>
    <div>
      <h2>{{ title }}</h2>
      <p v-if="description">{{ description }}</p>
    </div>
    <slot />
  </section>
</template>
