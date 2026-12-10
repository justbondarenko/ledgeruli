<script setup lang="ts">
import type { DateValue } from '@internationalized/date'
import { DateFormatter, getLocalTimeZone, parseDate } from '@internationalized/date'
import { CalendarIcon } from '@lucide/vue'
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/**
 * The shadcn calendar behind a popover, talking plain ISO dates so callers keep
 * storing and validating the same `YYYY-MM-DD` strings the rest of the app uses.
 */
const props = defineProps<{
  modelValue: string
  id?: string
  min?: string
  max?: string
  invalid?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

// Popover renders no element of its own, so anything the caller puts on this
// component — a test id, an aria attribute — would be dropped. Put it on the
// button the caller actually sees.
defineOptions({ inheritAttrs: false })

const timeZone = getLocalTimeZone()
const dateFormatter = new DateFormatter('en-US', { dateStyle: 'long' })

// parseDate throws on anything that is not a calendar date, and an empty field
// while someone is still choosing is not an error.
function toCalendarDate(value?: string) {
  if (!value) return undefined
  try {
    return parseDate(value)
  } catch {
    return undefined
  }
}

const selected = computed(() => toCalendarDate(props.modelValue))
const minValue = computed(() => toCalendarDate(props.min))
const maxValue = computed(() => toCalendarDate(props.max))

const label = computed(() =>
  selected.value
    ? dateFormatter.format(selected.value.toDate(timeZone))
    : (props.placeholder ?? 'Choose a date'),
)

function onSelect(value: DateValue | undefined, close: () => void) {
  if (value) emit('update:modelValue', value.toString())
  close()
}
</script>

<template>
  <Popover v-slot="{ close }">
    <PopoverTrigger as-child>
      <Button
        v-bind="$attrs"
        :id="id"
        type="button"
        variant="outline"
        class="date-field w-full justify-start text-left font-normal"
        :aria-invalid="invalid || undefined"
      >
        <CalendarIcon data-icon="inline-start" />
        {{ label }}
      </Button>
    </PopoverTrigger>
    <PopoverContent class="w-auto p-0" align="start">
      <Calendar
        :model-value="selected"
        :default-placeholder="selected"
        :min-value="minValue"
        :max-value="maxValue"
        initial-focus
        prevent-deselect
        @update:model-value="(value) => onSelect(value as DateValue | undefined, close)"
      />
    </PopoverContent>
  </Popover>
</template>
