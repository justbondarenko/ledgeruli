<script setup lang="ts">
import { computed } from 'vue'
import type { Invoice } from '#shared/schemas/invoice'
import { isOverdue } from '#shared/utils/invoice'

const props = defineProps<{
  invoice: Pick<Invoice, 'status' | 'dueDate'>
}>()

// Overdue is not a stored status — it is an issued invoice whose due date has
// passed, so it is derived here rather than written anywhere.
const state = computed(() => (isOverdue(props.invoice) ? 'overdue' : props.invoice.status))

const STYLES: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  issued: 'bg-accent text-accent-foreground',
  overdue: 'bg-warning/10 text-warning',
  paid: 'bg-success/10 text-success',
  void: 'bg-muted text-muted-foreground line-through',
}
</script>

<template>
  <span
    class="status-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-xs font-medium capitalize tracking-normal"
    :class="STYLES[state]"
    :data-status="state"
    data-testid="invoice-status-badge"
  >
    {{ state }}
  </span>
</template>
