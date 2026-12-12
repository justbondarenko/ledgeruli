<script setup lang="ts">
defineProps<{ label: string; path: string; section?: boolean }>()
const visible = useDelayedLoading(() => true)
</script>

<template>
  <div data-print-hide>
    <span role="status" class="sr-only">{{ visible ? label : '' }}</span>
    <div aria-busy="true" :class="visible ? 'motion-safe:motion-enter' : 'invisible'">
      <span v-if="visible" class="hidden text-body-sm text-muted-foreground motion-reduce:block" aria-hidden="true">
        {{ label }}
      </span>
      <PageSkeleton :path="path" :section="section" />
    </div>
  </div>
</template>
