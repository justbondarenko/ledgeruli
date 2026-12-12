<script setup lang="ts">
import { Check, Copy } from '@lucide/vue'
import { Button } from '@/components/ui/button'

defineProps<{ label: string; copied: boolean; iconOnly?: boolean; inline?: boolean }>()
defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <component
    :is="inline ? 'button' : Button"
    type="button"
    :aria-label="copied ? 'Copied' : label"
    :title="iconOnly ? (copied ? 'Copied' : label) : undefined"
    @click="$emit('click', $event)"
  >
    <slot v-if="inline" />
    <Check v-if="copied" aria-hidden="true" class="size-4 text-success" />
    <Copy v-else aria-hidden="true" class="size-4" />
    <template v-if="!inline && !iconOnly">{{ label }}</template>
  </component>
</template>
