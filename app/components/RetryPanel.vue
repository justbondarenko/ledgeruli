<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'

defineProps<{ title: string; description: string; pending: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <EmptyState error :icon="CircleAlert" :title="title" :description="description">
    <RetryButton label="Try again" :pending="pending" @retry="$emit('retry')" />
  </EmptyState>
</template>
