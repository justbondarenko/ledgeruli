<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import type { Invoice } from '#shared/schemas/invoice'
import { formatDate } from '#shared/utils/dates'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const props = defineProps<{
  open: boolean
  invoice: Invoice
  provisionalNumber: string | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'issued', invoice: Invoice): void
}>()

const issuing = ref(false)

async function confirm() {
  if (issuing.value) return
  issuing.value = true
  try {
    const issued = await $fetch<Invoice>(`/api/invoices/${props.invoice.id}/issue`, {
      method: 'POST',
    })
    showSuccessToast(`Issued as ${issued.number}.`)
    emit('issued', issued)
    emit('update:open', false)
  } catch (error) {
    const payload = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(payload.data?.data?.error?.message ?? 'The invoice could not be issued.')
  } finally {
    issuing.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[480px]" data-testid="issue-dialog">
      <DialogHeader>
        <DialogTitle>Issue this invoice?</DialogTitle>
        <DialogDescription>
          It will be numbered
          <strong class="text-foreground">{{ provisionalNumber ?? 'the next in sequence' }}</strong>
          and can no longer be edited.
        </DialogDescription>
      </DialogHeader>

      <!-- The one field worth a second look before the document is final. -->
      <p class="rounded-md border border-border bg-muted/50 p-base text-body-sm">
        Pay until
        <strong class="text-foreground" data-testid="issue-due-date">
          {{ formatDate(invoice.dueDate) }}</strong
        >. Change it before you proceed if that is wrong.
      </p>

      <DialogFooter class="gap-sm sm:gap-0">
        <ActionButton
          action="cancel"
          label="Cancel"
          variant="outline"
          :disabled="issuing"
          @click="emit('update:open', false)"
        />
        <ActionButton
          label="Issue invoice"
          :loading="issuing"
          pending-label="Issuing…"
          data-testid="confirm-issue"
          @click="confirm"
        />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
