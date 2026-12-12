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
  handoff?: boolean
  record: LedgerRecord | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'updated', record: LedgerRecord): void
  (e: 'refresh'): void
}>()

function onSaved(record: LedgerRecord) {
  emit('updated', record)
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent :data-record-handoff="handoff" class="max-h-[90vh] overflow-y-auto sm:max-w-[540px]" data-testid="edit-dialog">
      <DialogHeader>
        <DialogTitle>Edit record</DialogTitle>
        <DialogDescription class="sr-only">Edit income record details</DialogDescription>
      </DialogHeader>

      <Form
        v-if="record"
        :record="record"
        @saved="onSaved"
        @refresh="emit('refresh')"
        @cancel="emit('update:open', false)"
      />
    </DialogContent>
  </Dialog>
</template>
