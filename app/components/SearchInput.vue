<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'

defineProps<{
  modelValue: string
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

function clearSearch(event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement
  button.closest('[data-slot="input-group"]')?.querySelector('input')?.focus()
  emit('update:modelValue', '')
}
</script>

<template>
  <InputGroup class="search-control h-9 w-full sm:w-[280px]">
    <InputGroupAddon>
      <Search aria-hidden="true" />
    </InputGroupAddon>
    <!--
      model-value, not :value + @input: the Input primitive binds its own
      v-model to the native element, and a raw value attribute fights it — the
      re-render puts the old text back.
    -->
    <InputGroupInput
      type="search"
      :placeholder="placeholder"
      :aria-label="placeholder || 'Search'"
      :model-value="modelValue"
      data-testid="search-input"
      @update:model-value="(value: string | number) => emit('update:modelValue', String(value))"
    />
    <InputGroupAddon align="inline-end" class="w-8">
      <InputGroupButton
        v-if="modelValue"
        class="motion-safe:motion-enter"
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label="Clear search"
        data-testid="search-clear"
        @click="clearSearch"
      >
        <X aria-hidden="true" />
      </InputGroupButton>
    </InputGroupAddon>
  </InputGroup>
</template>
