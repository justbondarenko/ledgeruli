<script setup lang="ts">
import { Check, LockKeyhole } from '@lucide/vue'
defineProps<{ stage: number; locked?: boolean }>()
const steps = ['Choose month', 'Verify income', 'Fill the return', 'Pay and check']
</script>

<template>
  <nav class="filing-progress" aria-label="Declaration progress">
    <ol class="relative isolate grid grid-cols-4 gap-1">
      <li
        v-for="(label, index) in steps"
        :key="label"
        :aria-current="index + 1 === stage ? 'step' : undefined"
        class="flex min-w-0 items-center gap-sm"
        :class="index < stage ? 'text-foreground' : 'text-muted-foreground'"
      >
        <span
          class="flex size-6 shrink-0 items-center justify-center rounded-full border text-label-md font-semibold"
          :class="index + 1 < stage ? 'border-success bg-success text-success-foreground' :
            index + 1 === stage ? 'border-primary bg-primary text-primary-foreground' : 'border-border'"
        >
          <Check v-if="index + 1 < stage" aria-hidden="true" class="size-3.5 motion-safe:motion-attention" />
          <template v-else-if="locked && index >= 2">
            <LockKeyhole class="size-3 motion-safe:motion-enter" aria-hidden="true" />
            <span class="sr-only">Locked</span>
          </template>
          <span v-else>{{ index + 1 }}</span>
        </span>
        <span class="step-label text-label-md">{{ label }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
li, li > span:first-child {
  transition: background-color var(--motion-control), border-color var(--motion-control), color var(--motion-control);
}
</style>
