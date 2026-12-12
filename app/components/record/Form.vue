<script setup lang="ts">
import { getLocalTimeZone, today } from '@internationalized/date'
import {
  Asterisk,
  CheckIcon,
  ChevronDownIcon,
  Paperclip,
  Save,
  TriangleAlert,
  Upload,
  X,
} from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { showSuccessToast } from '@/lib/statusToast'
import type { Currency, LedgerRecord } from '#shared/schemas/record'
import { recordInputSchema, recordUpdateSchema } from '#shared/schemas/record'
import { multiplyDecimals } from '#shared/utils/decimal'
import DatePicker from '@/components/DatePicker.vue'
import AttachmentManager from '@/components/record/AttachmentManager.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DialogFooter } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Textarea } from '@/components/ui/textarea'

const props = withDefaults(
  defineProps<{
    record?: LedgerRecord | null
    dismissOnSave?: boolean
  }>(),
  {
    record: null,
  },
)

const emit = defineEmits<{
  (e: 'saved', record: LedgerRecord): void
  (e: 'refresh' | 'cancel'): void
}>()

// Plain ISO dates, the same strings the API and the schemas speak.
const todayDate = today(getLocalTimeZone()).toString()
const date = ref(todayDate)
const amount = ref<string | number>('')
const currency = ref<Currency>('USD')
const notes = ref('')
const attachments = ref<File[]>([])
const fileInputKey = ref(0)
const saving = ref(false)
const retrying = ref(false)
const hydrated = ref(false)
const savedRecord = ref<LedgerRecord | null>(null)
const submitError = ref('')
const saveMessage = computed<string>((previous) =>
  retrying.value && saving.value ? (previous ?? '') : submitError.value,
)
const errors = reactive<Record<string, string>>({})
const currentRate = ref<string | null>(null)
const rateLoading = ref(false)
const rateError = ref(false)
let rateRequestId = 0

async function fetchRate() {
  const dateStr = date.value
  if (!dateStr || !currency.value) {
    currentRate.value = null
    return
  }

  const requestId = ++rateRequestId
  rateLoading.value = true
  rateError.value = false

  try {
    const data = await $fetch<{ rate: string }>('/api/rate', {
      query: {
        date: dateStr,
        currency: currency.value,
      },
    })
    if (requestId === rateRequestId) {
      currentRate.value = data.rate
    }
  } catch {
    if (requestId === rateRequestId) {
      rateError.value = true
      currentRate.value = null
    }
  } finally {
    if (requestId === rateRequestId) {
      rateLoading.value = false
    }
  }
}

watch(
  [() => date.value, () => currency.value],
  () => {
    fetchRate()
  },
  { immediate: true },
)

const convertedGEL = computed(() => {
  const trimmed = String(amount.value ?? '').trim()
  if (!trimmed || !currentRate.value) return null
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null
  if (Number(trimmed) <= 0) return null
  try {
    return multiplyDecimals(trimmed, currentRate.value)
  } catch {
    return null
  }
})

onMounted(() => {
  hydrated.value = true
})

function clearErrors() {
  Object.assign(errors, {
    date: '',
    amount: '',
    currency: '',
    notes: '',
    attachments: '',
  })
}

const fileInput = ref<HTMLInputElement | null>(null)

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function handleFiles(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const newFiles = Array.from(input.files ?? [])
  if (attachments.value.length + newFiles.length > 10) {
    errors.attachments = 'Choose no more than 10 files.'
  } else {
    errors.attachments = ''
  }
  attachments.value = [...attachments.value, ...newFiles].slice(0, 10)
  input.value = ''
}

const fileKeys = new WeakMap<File, number>()
let nextFileKey = 0
function fileKey(file: File) {
  if (!fileKeys.has(file)) fileKeys.set(file, ++nextFileKey)
  return fileKeys.get(file)
}

function removeFile(index: number) {
  attachments.value.splice(index, 1)
  if (attachments.value.length <= 10) {
    errors.attachments = ''
  }
}

function messageFromError(error: unknown) {
  const payload = error as {
    data?: { error?: { message?: string }; data?: { error?: { message?: string } } }
    message?: string
  }
  return (
    payload.data?.data?.error?.message ??
    payload.data?.error?.message ??
    payload.message ??
    'The record could not be saved.'
  )
}

watch(
  () => props.record,
  (rec) => {
    if (rec) {
      date.value = rec.date
      amount.value = rec.amount
      currency.value = rec.currency
      notes.value = rec.notes ?? ''
      currentRate.value = rec.rate
    } else {
      date.value = todayDate
      amount.value = ''
      currency.value = 'USD'
      notes.value = ''
      attachments.value = []
      currentRate.value = null
    }
  },
  { immediate: true },
)

async function retrySave() {
  retrying.value = true
  try {
    await save()
  } finally {
    retrying.value = false
  }
}

async function save() {
  if (saving.value) return

  clearErrors()
  submitError.value = ''
  savedRecord.value = null

  if (props.record) {
    const parsed = recordUpdateSchema.safeParse({
      date: date.value,
      amount: String(amount.value).trim(),
      currency: currency.value,
      notes: notes.value.trim() || null,
    })

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = String(issue.path[0] ?? 'form')
        errors[path] ||= issue.message
      }
      return
    }

    saving.value = true
    try {
      const updated = await $fetch<LedgerRecord>(`/api/records/${props.record.id}`, {
        method: 'PATCH',
        body: parsed.data,
      })
      savedRecord.value = updated
      emit('saved', updated)
      showSuccessToast('Record updated.')
    } catch (error) {
      submitError.value = messageFromError(error)
    } finally {
      saving.value = false
    }
    return
  }

  const parsed = recordInputSchema.safeParse({
    date: date.value,
    amount: String(amount.value),
    currency: currency.value,
    notes: notes.value || undefined,
  })

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = String(issue.path[0] ?? 'form')
      errors[path] ||= issue.message
    }
    return
  }

  const oversized = attachments.value.find((file) => file.size > 10 * 1024 * 1024)
  if (oversized) {
    errors.attachments = `${oversized.name} is larger than 10 MB.`
    return
  }

  if (attachments.value.length > 10) {
    errors.attachments = 'Choose no more than 10 files.'
    return
  }

  const body = new FormData()
  body.set('date', parsed.data.date)
  body.set('amount', parsed.data.amount)
  body.set('currency', parsed.data.currency)
  if (parsed.data.notes) body.set('notes', parsed.data.notes)
  for (const file of attachments.value) body.append('attachments', file)

  saving.value = true
  try {
    const record = await $fetch<LedgerRecord>('/api/records', {
      method: 'POST',
      body,
    })
    savedRecord.value = record
    emit('saved', record)
    // The host dismisses the form. Preserve its contents through the exit.
    if (!props.dismissOnSave) {
      amount.value = ''
      notes.value = ''
      attachments.value = []
      fileInputKey.value += 1
    }
    showSuccessToast('Record saved.')
  } catch (error) {
    submitError.value = messageFromError(error)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-lg">
    <Alert v-if="saveMessage" variant="destructive" data-testid="save-error" class="motion-safe:motion-enter">
      <TriangleAlert />
      <AlertTitle>Could not save the record</AlertTitle>
      <AlertDescription class="flex flex-wrap items-center justify-between gap-sm">
        <span>{{ saveMessage }}</span>
        <RetryButton :pending="saving" @retry="retrySave" />
      </AlertDescription>
    </Alert>

    <form class="grid gap-5" :data-hydrated="hydrated ? 'true' : undefined" novalidate @submit.prevent="save">
      <div>
        <FieldGroup>
          <Field :data-invalid="errors.date ? true : undefined">
            <FieldLabel for="record-date">
              Date
              <Asterisk class="text-destructive size-2" aria-hidden="true" />
            </FieldLabel>
            <!-- Money cannot land tomorrow, so the calendar stops at today. -->
            <DatePicker
              id="record-date"
              v-model="date"
              :max="todayDate"
              :invalid="Boolean(errors.date)"
              aria-describedby="record-date-feedback"
            />
            <FieldFeedback
              id="record-date-feedback"
              :error="errors.date"
              hint="The date the payment landed in your account."
            />
          </Field>

          <Field :data-invalid="errors.amount || errors.currency ? true : undefined">
            <FieldLabel for="record-amount">
              Amount
              <Asterisk class="text-destructive size-2" aria-hidden="true" />
            </FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="record-amount"
                v-model="amount"
                type="number"
                inputmode="decimal"
                min="0"
                step="any"
                placeholder="0.00"
                :data-testid="record ? 'edit-amount-input' : 'record-amount'"
                :aria-invalid="errors.amount ? true : undefined"
                aria-describedby="record-rate record-amount-feedback"
                required
              />
              <InputGroupAddon align="inline-end">
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <InputGroupButton
                      id="record-currency"
                      type="button"
                      variant="ghost"
                      class="!pr-1.5"
                      :aria-invalid="errors.currency ? true : undefined"
                      :aria-label="`Currency: ${currency}. Change currency`"
                      data-testid="currency-trigger"
                    >
                      {{ currency }}
                      <ChevronDownIcon data-icon="inline-end" />
                    </InputGroupButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuGroup>
                      <DropdownMenuItem @select="currency = 'USD'">
                        USD
                        <CheckIcon v-if="currency === 'USD'" class="ml-auto" />
                      </DropdownMenuItem>
                      <DropdownMenuItem @select="currency = 'EUR'">
                        EUR
                        <CheckIcon v-if="currency === 'EUR'" class="ml-auto" />
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </InputGroupAddon>
            </InputGroup>
            <RateFeedback
              id="record-rate"
              :currency="currency"
              :rate="currentRate"
              :converted="convertedGEL"
              :pending="rateLoading"
              :failed="rateError"
            />
            <FieldFeedback
              id="record-amount-feedback"
              :error="errors.amount || errors.currency"
              wrap
            />
          </Field>

          <Field v-if="!record" :data-invalid="errors.attachments ? true : undefined">
            <FieldLabel>
              Attachments
              <span class="text-muted-foreground text-xs font-normal">(optional)</span>
            </FieldLabel>

            <div class="flex flex-col gap-xs">
              <div class="flex items-center gap-sm">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="attachments.length >= 10"
                  data-testid="choose-attachments-button"
                  aria-describedby="record-attachments-feedback"
                  @click="fileInput?.click()"
                >
                  <Upload class="size-3.5 mr-1" />
                  {{ attachments.length > 0 ? 'Add more files' : 'Browse files' }}
                </Button>
                <span class="text-xs text-muted-foreground">
                  {{ attachments.length }}/10 files (max 10 MB each)
                </span>
              </div>

              <input
                id="record-attachments"
                ref="fileInput"
                :key="fileInputKey"
                type="file"
                multiple
                class="hidden"
                :aria-invalid="errors.attachments ? true : undefined"
                @change="handleFiles"
              />

              <MotionRows
                tag="ul"
                class="divide-y divide-border rounded-lg bg-background mt-1 overflow-hidden border empty:hidden"
              >
                <li
                  v-for="(file, idx) in attachments"
                  :key="fileKey(file)"
                  class="flex items-center justify-between px-sm py-1.5 text-xs"
                >
                  <div class="flex items-center gap-2 min-w-0 pr-2">
                    <Paperclip class="size-3.5 text-muted-foreground shrink-0" />
                    <span class="truncate font-medium">{{ file.name }}</span>
                    <span class="text-muted-foreground">({{ formatBytes(file.size) }})</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    class="text-muted-foreground hover:text-destructive shrink-0"
                    title="Remove file"
                    @click="removeFile(idx)"
                  >
                    <X class="size-3.5" />
                  </Button>
                </li>
              </MotionRows>
            </div>

            <FieldFeedback id="record-attachments-feedback" :error="errors.attachments" />
          </Field>

          <div v-else class="flex flex-col gap-xs">
            <AttachmentManager
              :record-id="record.id"
              :attachments="record.attachments"
              @changed="emit('refresh')"
            />
          </div>

          <Field :data-invalid="errors.notes ? true : undefined">
            <FieldLabel for="record-notes">
              Notes
              <span class="text-muted-foreground text-xs font-normal">(optional)</span>
            </FieldLabel>
            <Textarea
              id="record-notes"
              v-model="notes"
              maxlength="1000"
              placeholder="Client, invoice reference, or context"
              :aria-invalid="errors.notes ? true : undefined"
              aria-describedby="record-notes-feedback"
            />
            <FieldFeedback
              id="record-notes-feedback"
              :error="errors.notes"
              hint="Up to 1,000 characters."
            />
          </Field>
        </FieldGroup>
      </div>

      <DialogFooter class="pt-2">
        <ActionButton action="cancel" label="Cancel" variant="outline" @click="emit('cancel')" />
        <ActionButton
          type="submit"
          :icon="Save"
          :label="record ? 'Save changes' : 'Save record'"
          :loading="saving && !retrying"
          pending-label="Saving…"
          :disabled="saving || rateLoading || !currentRate"
          :data-testid="record ? 'save-edit-button' : undefined"
        />
      </DialogFooter>
    </form>
  </div>
</template>
