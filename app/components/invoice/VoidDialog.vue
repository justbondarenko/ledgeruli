<script setup lang="ts">
import { ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import type { Invoice } from '#shared/schemas/invoice'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'

const props = defineProps<{
  open: boolean
  invoice: Invoice
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'voided', invoice: Invoice): void
}>()

const reason = ref('')
const voiding = ref(false)

watch(
  () => props.open,
  (open) => {
    if (open) reason.value = ''
  },
)

async function confirm() {
  if (!props.open || voiding.value) return
  voiding.value = true
  try {
    const voided = await $fetch<Invoice>(`/api/invoices/${props.invoice.id}/void`, {
      method: 'POST',
      body: { reason: reason.value },
    })
    showSuccessToast('Invoice voided.')
    emit('voided', voided)
    emit('update:open', false)
  } catch (error) {
    const payload = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(payload.data?.data?.error?.message ?? 'The invoice could not be voided.')
  } finally {
    voiding.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[480px]" data-testid="void-dialog">
      <DialogHeader>
        <DangerTitle :pending="voiding">Void {{ invoice.number }}?</DangerTitle>
        <DialogDescription>
          The invoice keeps its number and stays in the list, marked void. This cannot be undone.
        </DialogDescription>
      </DialogHeader>

      <Field>
        <FieldLabel for="void-reason">
          Reason <span class="text-muted-foreground">(optional)</span>
        </FieldLabel>
        <Textarea id="void-reason" v-model="reason" rows="2" data-testid="void-reason" />
      </Field>

      <DialogFooter class="gap-sm sm:gap-0">
        <ActionButton
          action="cancel"
          label="Cancel"
          variant="outline"
          :disabled="voiding"
          @click="emit('update:open', false)"
        />
        <ActionButton
          variant="destructive"
          label="Void invoice"
          :loading="voiding"
          pending-label="Voiding…"
          data-testid="confirm-void"
          @click="confirm"
        />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
