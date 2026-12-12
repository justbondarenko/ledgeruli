<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { showDeleteToast } from '@/lib/statusToast'
import type { LedgerRecord } from '#shared/schemas/record'
import { formatDate } from '#shared/utils/dates'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'

const props = defineProps<{
  open: boolean
  handoff?: boolean
  record: LedgerRecord | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'deleted', id: string): void
}>()

const deleting = ref(false)

async function confirmDelete() {
  if (!props.record || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/records/${props.record.id}`, { method: 'DELETE' })
    showDeleteToast('Record deleted.')
    emit('deleted', props.record.id)
    emit('update:open', false)
  } catch {
    toast.error('Failed to delete record.')
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent :data-record-handoff="handoff" class="sm:max-w-[425px]" data-testid="delete-dialog">
      <DialogHeader>
        <DangerTitle :pending="deleting">Delete record</DangerTitle>
        <DialogDescription>
          Are you sure you want to delete this record from {{ record?.date ? formatDate(record.date) : '' }} for
          {{ record?.amount }} {{ record?.currency }}? This action cannot be undone and will delete any attached files.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter class="gap-sm sm:gap-0">
        <ActionButton
          action="cancel"
          label="Cancel"
          variant="outline"
          :disabled="deleting"
          @click="emit('update:open', false)"
        />
        <ActionButton
          variant="destructive"
          action="delete"
          label="Delete"
          :loading="deleting"
          pending-label="Deleting…"
          data-testid="confirm-delete-button"
          @click="confirmDelete"
        />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
