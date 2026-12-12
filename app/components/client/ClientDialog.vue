<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import type { Client } from '#shared/schemas/client'
import { clientInputSchema } from '#shared/schemas/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

const props = defineProps<{
  open: boolean
  client: Client | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'saved', client: Client): void
}>()

const FIELDS = [
  { key: 'legalName', label: 'Legal name', required: true, span: true },
  { key: 'taxId', label: 'Tax ID', required: false, span: false },
  { key: 'email', label: 'Email', required: false, span: false },
  { key: 'addressLine1', label: 'Address', required: false, span: true },
  { key: 'addressLine2', label: 'Address line 2', required: false, span: true },
  { key: 'postalCode', label: 'Postal code', required: false, span: false },
  { key: 'city', label: 'City', required: false, span: false },
  { key: 'country', label: 'Country', required: false, span: false },
  { key: 'phone', label: 'Phone', required: false, span: false },
] as const

type FieldKey = (typeof FIELDS)[number]['key']

const values = reactive<Record<FieldKey, string>>({
  legalName: '',
  taxId: '',
  email: '',
  addressLine1: '',
  addressLine2: '',
  postalCode: '',
  city: '',
  country: '',
  phone: '',
})
const errors = reactive<Record<string, string>>({})
const saving = ref(false)

watch(
  () => [props.open, props.client] as const,
  ([open, client]) => {
    if (!open) return
    for (const key of Object.keys(values) as FieldKey[]) values[key] = client?.[key] ?? ''
    for (const key of Object.keys(errors)) errors[key] = ''
  },
  { immediate: true },
)

async function save() {
  if (saving.value) return
  for (const key of Object.keys(errors)) errors[key] = ''

  const parsed = clientInputSchema.safeParse({ ...values })
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = String(issue.path[0] ?? 'form')
      errors[path] ||= issue.message
    }
    return
  }

  saving.value = true
  try {
    const client = props.client
      ? await $fetch<Client>(`/api/clients/${props.client.id}`, {
          method: 'PUT',
          body: parsed.data,
        })
      : await $fetch<Client>('/api/clients', { method: 'POST', body: parsed.data })

    showSuccessToast(props.client ? 'Client updated.' : 'Client added.')
    emit('saved', client)
    emit('update:open', false)
  } catch {
    toast.error('The client could not be saved.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[560px]" data-testid="client-dialog">
      <DialogHeader>
        <DialogTitle>{{ client ? 'Edit client' : 'Add client' }}</DialogTitle>
        <DialogDescription>
          An invoice copies these details, so later edits leave issued invoices alone.
        </DialogDescription>
      </DialogHeader>

      <form class="flex flex-col gap-base" @submit.prevent="save">
        <div class="feedback-fields grid gap-x-base sm:grid-cols-2">
          <Field
            v-for="field in FIELDS"
            :key="field.key"
            :class="field.span ? 'sm:col-span-2' : ''"
            :data-invalid="Boolean(errors[field.key])"
          >
            <FieldLabel :for="`client-${field.key}`">
              {{ field.label }}
              <span v-if="!field.required" class="text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              :id="`client-${field.key}`"
              v-model="values[field.key]"
              :data-testid="`client-${field.key}`"
              :aria-invalid="Boolean(errors[field.key])"
              :aria-describedby="`client-${field.key}-feedback`"
            />
            <FieldFeedback
              :id="`client-${field.key}-feedback`"
              :error="errors[field.key]"
            />
          </Field>
        </div>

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
            data-testid="client-save"
          />
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
