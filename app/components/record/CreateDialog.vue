<script setup lang="ts">
import type { LedgerRecord } from '#shared/schemas/record'
import Form from '@/components/record/Form.vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'saved', record: LedgerRecord): void
}>()

function onSaved(record: LedgerRecord) {
  emit('saved', record)
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent
      class="max-h-[90vh] overflow-y-auto sm:max-w-[540px]"
      data-testid="create-dialog"
    >
      <DialogHeader>
        <DialogTitle>Add new record</DialogTitle>
        <DialogDescription class="sr-only">Add an income record to the ledger</DialogDescription>
      </DialogHeader>

      <Form @saved="onSaved" @cancel="emit('update:open', false)" />
    </DialogContent>
  </Dialog>
</template>
