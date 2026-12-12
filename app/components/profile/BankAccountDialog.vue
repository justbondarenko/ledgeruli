<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import type { BankAccount } from '#shared/schemas/profile'
import { bankAccountInputSchema } from '#shared/schemas/profile'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

const props = defineProps<{
  open: boolean
  account: BankAccount | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'saved'): void
}>()

const FIELDS = [
  { key: 'label', label: 'Label', hint: 'Only you see this — "Bank of Georgia USD".' },
  { key: 'beneficiary', label: 'Beneficiary' },
  { key: 'bankName', label: 'Bank name' },
  { key: 'iban', label: 'IBAN' },
  { key: 'swift', label: 'SWIFT / BIC' },
] as const

type FieldKey = (typeof FIELDS)[number]['key']

const values = reactive<Record<FieldKey, string>>({
  label: '',
  beneficiary: '',
  bankName: '',
  iban: '',
  swift: '',
})
const errors = reactive<Record<string, string>>({})
const saving = ref(false)

watch(
  () => [props.open, props.account] as const,
  ([open, account]) => {
    if (!open) return
    for (const key of Object.keys(values) as FieldKey[]) values[key] = account?.[key] ?? ''
    for (const key of Object.keys(errors)) errors[key] = ''
  },
  { immediate: true },
)

async function save() {
  if (saving.value) return
  for (const key of Object.keys(errors)) errors[key] = ''

  const parsed = bankAccountInputSchema.safeParse({ ...values })
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = String(issue.path[0] ?? 'form')
      errors[path] ||= issue.message
    }
    return
  }

  saving.value = true
  try {
    if (props.account) {
      await $fetch(`/api/bank-accounts/${props.account.id}`, {
        method: 'PATCH',
        body: parsed.data,
      })
      showSuccessToast('Bank account updated.')
    } else {
      await $fetch('/api/bank-accounts', { method: 'POST', body: parsed.data })
      showSuccessToast('Bank account added.')
    }
    emit('saved')
    emit('update:open', false)
  } catch {
    toast.error('The bank account could not be saved.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[480px]" data-testid="bank-account-dialog">
      <DialogHeader>
        <DialogTitle>{{ account ? 'Edit bank account' : 'Add bank account' }}</DialogTitle>
        <DialogDescription>
          These details are printed on the invoice as the account to pay into.
        </DialogDescription>
      </DialogHeader>

      <form class="flex flex-col gap-base" @submit.prevent="save">
        <FieldGroup class="feedback-fields">
          <Field
            v-for="field in FIELDS"
            :key="field.key"
            :data-invalid="Boolean(errors[field.key])"
          >
            <FieldLabel :for="`bank-${field.key}`">{{ field.label }}</FieldLabel>
            <Input
              :id="`bank-${field.key}`"
              v-model="values[field.key]"
              :data-testid="`bank-${field.key}`"
              :aria-invalid="Boolean(errors[field.key])"
              :aria-describedby="`bank-${field.key}-feedback`"
            />
            <FieldFeedback
              :id="`bank-${field.key}-feedback`"
              :error="errors[field.key]"
            />
          </Field>
        </FieldGroup>

        <DialogFooter class="gap-sm sm:gap-0">
          <ActionButton
            action="cancel"
            label="Cancel"
            variant="outline"
            :disabled="saving"
            @click="emit('update:open', false)"
          />
          <ActionButton
            type="submit"
            label="Save"
            :loading="saving"
            pending-label="Saving…"
            data-testid="bank-account-save"
          />
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
