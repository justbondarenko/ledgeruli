<script setup lang="ts">
import { FieldDescription, FieldError } from '@/components/ui/field'

const props = defineProps<{
  error?: string | string[]
  hint?: string
  wrap?: boolean
}>()

const messages = computed(() =>
  (Array.isArray(props.error) ? props.error : [props.error]).filter(Boolean),
)
</script>

<template>
  <div class="field-feedback" :class="{ 'reserve-wrap': wrap }">
    <FieldDescription
      v-if="hint"
      class="motion-safe:motion-enter"
      :class="{ invisible: messages.length }"
      :aria-hidden="messages.length ? true : undefined"
    >
      {{ hint }}
    </FieldDescription>
    <FieldError
      v-if="messages.length"
      :key="messages.join('\n')"
      :errors="messages"
      class="motion-safe:motion-enter"
    />
  </div>
</template>

<style scoped>
/* Keep the hint's natural wrapping as the minimum, even when an error replaces it. */
.field-feedback {
  display: grid;
  min-height: 1.25rem;
  overflow-wrap: anywhere;
}
.reserve-wrap {
  container-type: inline-size;
}
@container (max-width: 18rem) {
  .reserve-wrap::before {
    content: '';
    grid-area: 1 / 1;
    min-height: 2.5rem;
  }
}
.field-feedback > * {
  grid-area: 1 / 1;
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}
</style>
