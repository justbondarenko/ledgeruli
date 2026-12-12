<script setup lang="ts">
const props = defineProps<{
  pending: boolean
  hasResults: boolean
  label: string
}>()

const showProgress = useDelayedLoading(() => props.pending)
const message = computed(() => `${props.hasResults ? 'Updating' : 'Loading'} ${props.label}…`)

// Ledger starts loading in its parent's mounted hook. Other lists can arrive already loaded.
const initial = ref(true)
onMounted(async () => {
  await nextTick()
  if (!props.pending) initial.value = false
})
watch(
  () => props.pending,
  (pending) => {
    if (!pending) initial.value = false
  },
)
</script>

<template>
  <div class="filter-results">
    <span role="status" class="sr-only">{{ showProgress ? message : '' }}</span>
    <div :aria-busy="pending">
      <!-- Keep the last layout in place during refresh. Never offer actions on old rows. -->
      <div v-if="initial && pending && !hasResults && $slots.loading" aria-hidden="true">
        <div :class="showProgress ? 'motion-safe:motion-enter' : 'invisible'">
          <span class="hidden text-body-sm text-muted-foreground motion-reduce:block">{{ message }}</span>
          <slot name="loading" />
        </div>
      </div>
      <div v-else class="relative">
        <div
          v-if="showProgress"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 z-[1] flex justify-center"
          :class="hasResults ? 'items-start pt-4' : 'items-center'"
          data-print-hide
        >
          <span
            class="inline-flex items-center gap-sm rounded-full border bg-popover px-4 py-2 text-body-sm font-medium text-popover-foreground shadow-sm motion-safe:motion-enter"
            :class="{ 'sticky top-[20dvh]': hasResults }"
          >
            <StatusIcon v-if="!hasResults" kind="data" class="size-5" />
            {{ message }}
          </span>
        </div>
        <div
          class="result-content flex min-w-0 flex-col gap-lg"
          :inert="pending"
          :class="{ 'is-refreshing': showProgress, invisible: showProgress && !hasResults }"
        >
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.result-content {
  transition: opacity var(--motion-enter);
}
.result-content.is-refreshing {
  opacity: 0.42;
  transition: opacity var(--motion-exit);
}
.is-refreshing :deep(.metric-value) {
  visibility: hidden;
}
</style>
