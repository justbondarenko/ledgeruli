<script setup lang="ts">
defineProps<{ title: string; eyebrow?: string }>()
</script>

<template>
  <header data-slot="page-header" class="page-heading">
    <div class="min-w-0">
      <div v-if="$slots.eyebrow || eyebrow" class="page-eyebrow">
        <slot name="eyebrow">{{ eyebrow }}</slot>
      </div>
      <div class="flex min-w-0 flex-wrap items-center gap-3">
        <slot name="leading" />
        <h1>
          <slot name="title">{{ title }}</slot>
        </h1>
        <slot name="badge" />
      </div>
    </div>
    <div v-if="$slots.actions" class="page-actions"><slot name="actions" /></div>
  </header>
</template>
