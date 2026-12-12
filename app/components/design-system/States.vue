<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { FileCheck2, SearchX } from '@lucide/vue'
import { useTimeoutFn } from '@vueuse/core'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const examples = {
  empty: 'Empty',
  filtered: 'No matches',
  error: 'Error',
  content: 'Content',
}
type Example = keyof typeof examples
const selected = ref<Example>('empty')
const request = ref<'load' | 'retry' | null>(null)
const failRetry = ref(false)
const retryFailed = ref(false)
const showBlocks = useDelayedLoading(() => request.value === 'load')
const { start } = useTimeoutFn(
  () => {
    if (request.value === 'retry') {
      retryFailed.value = failRetry.value
      if (!failRetry.value) selected.value = 'content'
    }
    request.value = null
  },
  1200,
  { immediate: false },
)

function choose(value: unknown) {
  if (request.value || typeof value !== 'string' || !Object.hasOwn(examples, value)) return
  selected.value = value as Example
  retryFailed.value = false
}

function run(kind: 'load' | 'retry') {
  if (request.value) return
  request.value = kind
  if (kind === 'load') retryFailed.value = false
  start()
}
</script>

<template>
  <section aria-labelledby="s-states" class="flex flex-col gap-base">
    <h2 id="s-states" class="text-heading-md">Empty states and retries</h2>
    <div class="flex flex-wrap items-center justify-between gap-md">
      <ToggleGroup v-segment
        type="single"
        variant="outline"
        class="flex-wrap"
        aria-label="Sample result"
        :model-value="selected"
        :disabled="!!request"
        @update:model-value="choose"
      >
        <ToggleGroupItem v-for="(label, id) in examples" :key="id" :value="id">
          {{ label }}
        </ToggleGroupItem>
      </ToggleGroup>
      <div class="flex flex-wrap items-center gap-md">
        <div class="flex items-center gap-sm">
          <Switch
            id="ds-retry-fails"
            v-model="failRetry"
            :disabled="selected !== 'error' || !!request"
          />
          <Label for="ds-retry-fails">Fail retry</Label>
        </div>
        <Button variant="outline" size="sm" :aria-disabled="!!request" @click="run('load')">
          Replay loading
        </Button>
      </div>
    </div>

    <span role="status" class="sr-only">{{ showBlocks ? 'Loading declarations…' : '' }}</span>
    <div class="state-preview grid" :aria-busy="request === 'load'">
      <div v-if="request === 'load'" class="grid place-items-center rounded-xl border bg-card">
        <span
          v-if="showBlocks"
          aria-hidden="true"
          class="flex items-center gap-sm text-body-sm text-muted-foreground motion-safe:motion-enter"
        >
          <StatusIcon kind="data" class="size-5" />Loading declarations…
        </span>
      </div>
      <EmptyState
        v-else-if="selected === 'empty'"
        :icon="FileCheck2"
        title="No filed declarations yet"
        description="Declarations you mark as submitted will appear here."
      />
      <EmptyState
        v-else-if="selected === 'filtered'"
        :icon="SearchX"
        title="No matching declarations"
        description="Nothing here matches the selected period."
      >
        <Button variant="outline" @click="choose('content')">Clear filters</Button>
      </EmptyState>
      <RetryPanel
        v-else-if="selected === 'error'"
        title="Could not load declarations"
        :description="
          retryFailed
            ? 'Still unable to load the submission history.'
            : 'Try loading the submission history again.'
        "
        :pending="request === 'retry'"
        @retry="run('retry')"
      />
      <div
        v-else
        class="flex flex-col justify-center rounded-xl border bg-card p-lg motion-safe:motion-enter"
      >
        <h3 class="text-heading-sm">Sample declarations</h3>
        <ul class="mt-sm divide-y">
          <li
            v-for="period in ['November', 'October', 'September']"
            :key="period"
            class="flex justify-between gap-sm py-md"
          >
            <span>{{ period }} 2026</span>
            <span class="text-body-sm text-success">Filed</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.state-preview {
  min-height: 21rem;
}
</style>
