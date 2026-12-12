<script setup lang="ts">
import { RefreshCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{ pending: boolean; label?: string; inline?: boolean }>(),
  { label: 'Retry' },
)
const emit = defineEmits<{ retry: [] }>()
// The calendar and declarations page can observe the same request.
const startedHere = ref(false)
const showRing = useDelayedLoading(() => props.pending && startedHere.value)

watch(() => props.pending, (pending) => {
  if (!pending) startedHere.value = false
})

async function retry() {
  if (props.pending || startedHere.value) return
  startedHere.value = true
  emit('retry')
  // A form can reject the retry during validation before it starts saving.
  await nextTick()
  if (!props.pending) startedHere.value = false
}
</script>

<template>
  <span class="inline-flex items-center">
    <span role="status" class="sr-only">{{ showRing ? 'Retrying…' : '' }}</span>
    <Button
      v-bind="$attrs"
      type="button"
      :variant="inline ? 'link' : 'outline'"
      :class="{ 'inline-retry': inline }"
      :aria-label="label"
      :aria-busy="pending"
      :aria-disabled="pending"
      @click="retry"
    >
      <span class="retry-icon grid size-4" aria-hidden="true">
        <RefreshCw class="size-4" :class="{ 'opacity-0': showRing }" />
        <StatusIcon v-if="showRing" kind="button" class="size-4 motion-safe:motion-enter" />
      </span>
      <span aria-hidden="true" class="grid">
        <span class="col-start-1 row-start-1" :class="{ invisible: showRing }">{{ label }}</span>
        <span class="col-start-1 row-start-1" :class="{ invisible: !showRing }">Retrying…</span>
      </span>
    </Button>
  </span>
</template>

<style scoped>
.retry-icon > svg {
  grid-area: 1 / 1;
  transition: opacity var(--motion-control);
}
button[aria-busy='true'] {
  cursor: progress;
}
button.inline-retry {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  min-height: 32px;
  padding-inline: 4px;
  gap: 5px;
}
</style>
