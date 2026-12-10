<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import type { Invoice } from '#shared/schemas/invoice'
import type { Currency, LedgerRecord } from '#shared/schemas/record'
import { invoicePaySchema } from '#shared/schemas/invoice'
import { formatCurrency } from '#shared/utils/currency'
import { todayIso } from '#shared/utils/dates'
import { multiplyDecimals } from '#shared/utils/decimal'
import DatePicker from '@/components/DatePicker.vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const props = defineProps<{
  open: boolean
  invoice: Invoice
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'paid', invoice: Invoice): void
}>()

const today = todayIso()

const form = reactive({
  amountReceived: props.invoice.total,
  currency: props.invoice.currency as Currency,
  date: today,
})
const errors = reactive<Record<string, string>>({})
const saving = ref(false)

// The rate is the day's, so it is fetched for whatever date is chosen — the
// same figure the record will be stored with.
const rate = ref<string | null>(null)
const rateError = ref(false)
let rateRequest = 0

watch(
  () => [props.open, form.date, form.currency] as const,
  async ([open, date, currency]) => {
    if (!open) return
    const request = ++rateRequest
    rate.value = null
    rateError.value = false
    try {
      const published = await $fetch<{ rate: string }>('/api/rate', { query: { date, currency } })
      if (request === rateRequest) rate.value = published.rate
    } catch {
      if (request === rateRequest) rateError.value = true
    }
  },
  { immediate: true },
)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    form.amountReceived = props.invoice.total
    form.currency = props.invoice.currency
    form.date = today
    for (const key of Object.keys(errors)) errors[key] = ''
  },
)

const gelAmount = computed(() => {
  const amount = form.amountReceived.trim()
  if (!rate.value || !/^\d+(\.\d+)?$/.test(amount)) return null
  return multiplyDecimals(amount, rate.value)
})

async function confirm() {
  if (saving.value) return
  for (const key of Object.keys(errors)) errors[key] = ''

  const parsed = invoicePaySchema.safeParse({ ...form, amountReceived: form.amountReceived.trim() })
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[0] ?? 'form')] ||= issue.message
    }
    return
  }

  saving.value = true
  try {
    const { invoice } = await $fetch<{ invoice: Invoice; record: LedgerRecord }>(
      `/api/invoices/${props.invoice.id}/pay`,
      { method: 'POST', body: parsed.data },
    )
    toast.success('Marked paid, and added to the ledger.')
    emit('paid', invoice)
    emit('update:open', false)
  } catch (error) {
    const payload = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(payload.data?.data?.error?.message ?? 'The payment could not be recorded.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[480px]" data-testid="pay-dialog">
      <DialogHeader>
        <DialogTitle>Mark {{ invoice.number }} paid</DialogTitle>
        <DialogDescription>
          This adds a ledger record for the money that arrived, at the NBG rate for the day it
          landed.
        </DialogDescription>
      </DialogHeader>

      <div class="flex flex-col gap-base">
        <div class="grid gap-base sm:grid-cols-2">
          <Field :data-invalid="Boolean(errors.amountReceived)">
            <FieldLabel for="pay-amount">Amount received</FieldLabel>
            <Input
              id="pay-amount"
              v-model="form.amountReceived"
              inputmode="decimal"
              data-testid="pay-amount"
            />
            <!-- Prefilled with the total, but fees and the spread come off. -->
            <FieldDescription>
              Invoiced {{ formatCurrency(invoice.total, invoice.currency) }}.
            </FieldDescription>
            <FieldError :errors="[errors.amountReceived]" />
          </Field>

          <Field>
            <FieldLabel for="pay-currency">Currency</FieldLabel>
            <Select
              :model-value="form.currency"
              @update:model-value="(value) => (form.currency = value as Currency)"
            >
              <SelectTrigger id="pay-currency" data-testid="pay-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field :data-invalid="Boolean(errors.date)">
          <FieldLabel for="pay-date">Date received</FieldLabel>
          <DatePicker id="pay-date" v-model="form.date" :max="today" data-testid="pay-date" />
          <FieldError :errors="[errors.date]" />
        </Field>

        <p
          class="rounded-md border border-border bg-muted/50 p-base text-body-sm"
          data-testid="pay-conversion"
        >
          <span v-if="rateError" class="text-destructive">
            No NBG rate for that date yet. Try another date.
          </span>
          <span v-else-if="gelAmount">
            1 {{ form.currency }} = {{ rate }} GEL —
            <strong class="text-foreground">{{ formatCurrency(gelAmount, 'GEL') }}</strong>
            will be recorded in the ledger.
          </span>
          <span v-else class="text-muted-foreground">Fetching the rate…</span>
        </p>
      </div>

      <DialogFooter class="gap-sm sm:gap-0">
        <Button
          type="button"
          variant="outline"
          :disabled="saving"
          @click="emit('update:open', false)"
        >
          Cancel
        </Button>
        <Button type="button" :disabled="saving" data-testid="confirm-pay" @click="confirm">
          {{ saving ? 'Recording…' : 'Mark paid' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
