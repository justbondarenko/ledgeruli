<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const { orientation = 'horizontal' } = defineProps<{ orientation?: 'horizontal' | 'vertical' }>()
const { store: appearance } = useAppearance()
const options = [
  { value: 'auto', label: 'System', icon: 'computer' },
  { value: 'light', label: 'Light', icon: 'sunny' },
  { value: 'dark', label: 'Dark', icon: 'moon-simple' },
] as const

// The preference is shared. Only the toggle that received the interaction draws.
const drawing = ref<(typeof options)[number]['value']>()
const reduced = usePreferredReducedMotion()
watch([appearance, reduced], () => {
  drawing.value = undefined
}, { flush: 'sync' })

function selectAppearance(value: unknown) {
  const option = options.find((item) => item.value === value)
  if (!option || appearance.value === option.value) return
  appearance.value = option.value
  if (reduced.value !== 'reduce') drawing.value = option.value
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
      <AppearanceIcon :name="option.icon" :draw="drawing === option.value" />
    </ToggleGroupItem>
  </ToggleGroup>
</template>
