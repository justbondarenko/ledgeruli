<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const { orientation = 'horizontal' } = defineProps<{ orientation?: 'horizontal' | 'vertical' }>()
const { store: appearance } = useAppearance()
const options = [
  { value: 'auto', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const

function selectAppearance(value: unknown) {
  const option = options.find((item) => item.value === value)
  if (option) appearance.value = option.value
}
</script>

<template>
  <ToggleGroup
    type="single"
    aria-label="Appearance"
    class="appearance-toggle"
    :orientation="orientation"
    :spacing="1"
    :model-value="appearance"
    :style="{ '--choice': options.findIndex((option) => option.value === appearance) }"
    @update:model-value="selectAppearance"
  >
    <ToggleGroupItem
      v-for="(option, index) in options"
      :key="option.value"
      :value="option.value"
      :title="option.label"
      :aria-label="option.label"
      :style="{ '--choice': index }"
    >
      <component :is="option.icon" aria-hidden="true" />
    </ToggleGroupItem>
  </ToggleGroup>
</template>
