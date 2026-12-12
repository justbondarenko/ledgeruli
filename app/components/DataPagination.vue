<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import type { Paginated } from '#shared/schemas/pagination'
import { PAGE_SIZES } from '#shared/schemas/pagination'
import { pageCount, pageRangeLabel } from '#shared/utils/pagination'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const props = defineProps<{
  /** The page that was fetched, including the size of the whole set. */
  result: Paginated<unknown>
  /** Plural noun used to name the page-size control. */
  label: string
}>()

const emit = defineEmits<{
  (e: 'update:page' | 'update:perPage', value: number): void
}>()

const pages = computed(() => pageCount(props.result.total, props.result.perPage))
const range = computed(() => pageRangeLabel(props.result))
</script>

<template>
  <div
    class="data-pagination flex flex-wrap items-center justify-between gap-base"
    data-testid="pagination"
    :data-page="result.page"
    :data-per-page="result.perPage"
    :data-total="result.total"
  >
    <span class="text-body-sm text-muted-foreground tabular-nums" data-testid="pagination-range">
      <span :key="range" class="inline-block motion-safe:motion-enter">{{ range }}</span>
    </span>

    <div class="flex items-center gap-sm">
      <Select
        :model-value="String(result.perPage)"
        @update:model-value="(value) => emit('update:perPage', Number(value))"
      >
        <SelectTrigger :aria-label="`Number of ${label} per page`" data-testid="page-size">
          <SelectValue />
        </SelectTrigger>
        <SelectContent class="min-w-0">
          <SelectGroup>
            <SelectItem v-for="size in PAGE_SIZES" :key="size" :value="String(size)">
              {{ size }}
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Button
        variant="outline"
        size="icon-lg"
        aria-label="Previous page"
        :disabled="result.page <= 1"
        data-testid="page-previous"
        @click="emit('update:page', result.page - 1)"
      >
        <ChevronLeft class="page-arrow-back" aria-hidden="true" />
      </Button>
      <Button
        variant="outline"
        size="icon-lg"
        aria-label="Next page"
        :disabled="result.page >= pages"
        data-testid="page-next"
        @click="emit('update:page', result.page + 1)"
      >
        <ChevronRight class="page-arrow-next" aria-hidden="true" />
      </Button>
    </div>
  </div>
</template>
