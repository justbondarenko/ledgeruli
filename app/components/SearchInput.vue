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
</script>

<template>
  <InputGroup class="h-9 w-full sm:w-[280px]">
    <InputGroupAddon>
      <Search />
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
    <InputGroupAddon v-if="modelValue" align="inline-end">
      <InputGroupButton
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label="Clear search"
        data-testid="search-clear"
        @click="emit('update:modelValue', '')"
      >
        <X />
      </InputGroupButton>
    </InputGroupAddon>
  </InputGroup>
</template>
