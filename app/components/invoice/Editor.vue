<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { Plus, Trash2 } from '@lucide/vue'
import { computed, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import type { BankAccount } from '#shared/schemas/profile'
import type { Client } from '#shared/schemas/client'
import type { Currency } from '#shared/schemas/record'
import type { Invoice, InvoiceDocument, InvoiceItem } from '#shared/schemas/invoice'
import { invoiceInputSchema } from '#shared/schemas/invoice'
import { dueDateDefault, todayIso } from '#shared/utils/dates'
import { invoiceTotal } from '#shared/utils/invoice'
import DatePicker from '@/components/DatePicker.vue'
import ClientDialog from '@/components/client/ClientDialog.vue'
import InvoiceDocumentView from '@/components/invoice/Document.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

const props = defineProps<{
  invoice?: Invoice | null
  clients: Client[]
  bankAccounts: BankAccount[]
  issuer: InvoiceDocument['issuer'] | null
  provisionalNumber: string | null
  /** Set when arriving from a client's page, so the picker starts on them. */
  initialClientId?: string | null
}>()

const ADD_CLIENT = '__add__'

const today = todayIso()

const form = reactive({
  clientId: props.invoice?.clientId ?? props.initialClientId ?? props.clients[0]?.id ?? '',
  bankAccountId:
    props.invoice?.bankAccountId ??
    props.bankAccounts.find((account) => account.isDefault)?.id ??
    props.bankAccounts[0]?.id ??
    '',
  currency: (props.invoice?.currency ?? 'USD') as Currency,
  issueDate: props.invoice?.issueDate ?? today,
  dueDate: props.invoice?.dueDate ?? dueDateDefault(today),
})

/** A textarea holds '', never null; the null lands when the item is saved. */
type EditorItem = Omit<InvoiceItem, 'description'> & { description: string }

const items = ref<EditorItem[]>(
  props.invoice?.items.map((item) => ({ ...item, description: item.description ?? '' })) ?? [
    blankItem(),
  ],
)
const errors = reactive<Record<string, string>>({})
const saving = ref(false)
const clientDialogOpen = ref(false)
const mobileView = ref<'form' | 'preview'>('form')
const localClients = ref<Client[]>([...props.clients])

function blankItem(): EditorItem {
  return { id: crypto.randomUUID(), title: '', description: '', amount: '' }
}

function removeItem(index: number, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement
  const row = button.closest('[data-invoice-line]')
  if (row && document.activeElement === button) {
    const next = row.nextElementSibling?.matches('[data-invoice-line]')
      ? row.nextElementSibling
      : row.previousElementSibling
    next?.querySelector('input')?.focus({ preventScroll: true })
  }
  items.value.splice(index, 1)
}

// Only while the due date is still the default: once it has been set by hand,
// moving the issue date must not silently overwrite the agreed payment date.
const dueDateTouched = ref(Boolean(props.invoice))
watch(
  () => form.issueDate,
  (issueDate, previous) => {
    if (!dueDateTouched.value && issueDate) form.dueDate = dueDateDefault(issueDate)
    else if (previous && form.dueDate < issueDate) form.dueDate = dueDateDefault(issueDate)
  },
)

const total = computed(() => invoiceTotal(items.value.filter((item) => item.amount)))

const selectedClient = computed(() =>
  localClients.value.find((client) => client.id === form.clientId),
)
const selectedBank = computed(() =>
  props.bankAccounts.find((account) => account.id === form.bankAccountId),
)

/** The preview is the real document component, fed the form as it stands. */
const preview = computed<InvoiceDocument>(() => ({
  number: props.invoice?.number ?? null,
  status: props.invoice?.status ?? 'draft',
  issueDate: form.issueDate || today,
  dueDate: form.dueDate || form.issueDate || today,
  currency: form.currency,
  total: total.value,
  items: items.value
    .filter((item) => item.title || item.amount)
    .map((item) => ({ ...item, description: item.description || null })),
  // Before the profile exists the preview still has to render something; the
  // page in front of this one refuses to open the editor in that state anyway.
  issuer: props.issuer ?? {
    legalName: '',
    addressLine1: '',
    addressLine2: null,
    city: '',
    postalCode: null,
    country: '',
    phone: null,
    email: null,
    taxId: '',
  },
  bank: selectedBank.value
    ? {
        beneficiary: selectedBank.value.beneficiary,
        bankName: selectedBank.value.bankName,
        iban: selectedBank.value.iban,
        swift: selectedBank.value.swift,
      }
    : { beneficiary: '', bankName: '', iban: '', swift: '' },
  client: selectedClient.value
    ? {
        legalName: selectedClient.value.legalName,
        addressLine1: selectedClient.value.addressLine1,
        addressLine2: selectedClient.value.addressLine2,
        city: selectedClient.value.city,
        postalCode: selectedClient.value.postalCode,
        country: selectedClient.value.country,
        phone: selectedClient.value.phone,
        email: selectedClient.value.email,
        taxId: selectedClient.value.taxId,
      }
    : {
        legalName: 'No client selected',
        addressLine1: null,
        addressLine2: null,
        city: null,
        postalCode: null,
        country: null,
        phone: null,
        email: null,
        taxId: null,
      },
}))

function onClientChange(value: unknown) {
  if (value === ADD_CLIENT) {
    clientDialogOpen.value = true
    return
  }
  form.clientId = String(value ?? '')
}

function onClientCreated(client: Client) {
  localClients.value = [...localClients.value, client]
  form.clientId = client.id
}

async function save() {
  if (saving.value) return
  for (const key of Object.keys(errors)) errors[key] = ''

  const parsed = invoiceInputSchema.safeParse({
    ...form,
    items: items.value
      .filter((item) => item.title || item.amount)
      .map((item) => ({ ...item, description: item.description || null })),
  })

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.join('.')
      errors[path] ||= issue.message
      // An item's error belongs on the items block, wherever in the array it is.
      if (path.startsWith('items')) errors.items ||= issue.message
    }
    return
  }

  saving.value = true
  try {
    const saved = props.invoice
      ? await $fetch<Invoice>(`/api/invoices/${props.invoice.id}`, {
          method: 'PATCH',
          body: parsed.data,
        })
      : await $fetch<Invoice>('/api/invoices', { method: 'POST', body: parsed.data })

    showSuccessToast('Draft saved.')
    await navigateTo(`/invoices/${saved.id}`)
  } catch (error) {
    const payload = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(payload.data?.data?.error?.message ?? 'The invoice could not be saved.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <PageHeader :title="invoice ? 'Edit draft' : 'New invoice'">
      <template #actions>
        <ActionButton
          action="cancel"
          label="Cancel"
          size="lg"
          variant="outline"
          @click="navigateTo(invoice ? `/invoices/${invoice.id}` : '/invoices')"
        />
        <ActionButton
          size="lg"
          label="Save draft"
          :loading="saving"
          pending-label="Saving…"
          data-testid="invoice-save"
          @click="save"
        />
      </template>
    </PageHeader>

    <!--
      Side by side on a laptop; on a phone the two switch places behind this
      control, because an A4 page next to a form does not fit a 390px screen.
      One DOM either way — the panels hide, they are not duplicated.
    -->
    <Tabs
      :model-value="mobileView"
      class="xl:hidden"
      @update:model-value="(value) => (mobileView = value as 'form' | 'preview')"
    >
      <TabsList v-segment class="w-full">
        <TabsTrigger value="form" class="flex-1" data-testid="editor-tab-form">Form</TabsTrigger>
        <TabsTrigger value="preview" class="flex-1" data-testid="editor-tab-preview">
          Preview
        </TabsTrigger>
      </TabsList>
    </Tabs>

    <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,.78fr)]">
      <div
        class="order-2 justify-center xl:order-1 xl:flex"
        :class="mobileView === 'preview' ? 'flex' : 'hidden'"
        data-testid="invoice-preview"
      >
        <InvoiceDocumentView
          :invoice="preview"
          :provisional-number="provisionalNumber"
          class="paper-preview"
        />
      </div>

      <div
        class="order-1 flex-col gap-base xl:order-2 xl:flex"
        :class="mobileView === 'form' ? 'flex' : 'hidden'"
        data-testid="invoice-form"
      >
        <Card>
          <CardHeader>
            <CardTitle>Client</CardTitle>
          </CardHeader>
          <CardContent class="flex flex-col gap-base">
            <Field :data-invalid="Boolean(errors.clientId)">
              <FieldLabel for="invoice-client">Bill to</FieldLabel>
              <Select :model-value="form.clientId" @update:model-value="onClientChange">
                <SelectTrigger
                  id="invoice-client"
                  data-testid="invoice-client"
                  :aria-invalid="Boolean(errors.clientId)"
                  aria-describedby="invoice-client-feedback"
                >
                  <SelectValue placeholder="Choose a client" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="client in localClients" :key="client.id" :value="client.id">
                    {{ client.legalName }}
                  </SelectItem>
                  <SelectItem :value="ADD_CLIENT" data-testid="invoice-add-client">
                    + Add new client
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldFeedback id="invoice-client-feedback" :error="errors.clientId" />
            </Field>

            <Field v-if="bankAccounts.length > 1">
              <FieldLabel for="invoice-bank">Paid into</FieldLabel>
              <Select
                :model-value="form.bankAccountId"
                @update:model-value="(value) => (form.bankAccountId = String(value ?? ''))"
              >
                <SelectTrigger id="invoice-bank" data-testid="invoice-bank">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="account in bankAccounts" :key="account.id" :value="account.id">
                    {{ account.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dates and currency</CardTitle>
          </CardHeader>
          <CardContent class="grid gap-base sm:grid-cols-2">
            <Field :data-invalid="Boolean(errors.issueDate)">
              <FieldLabel for="invoice-issue-date">Issue date</FieldLabel>
              <DatePicker
                id="invoice-issue-date"
                v-model="form.issueDate"
                :invalid="Boolean(errors.issueDate)"
                aria-describedby="invoice-issue-date-feedback"
                data-testid="invoice-issue-date"
              />
              <FieldFeedback id="invoice-issue-date-feedback" :error="errors.issueDate" />
            </Field>

            <Field :data-invalid="Boolean(errors.dueDate)">
              <FieldLabel for="invoice-due-date">Pay until</FieldLabel>
              <!-- Earlier than the issue date is not a date this invoice can
                   have, so the calendar will not offer it. -->
              <DatePicker
                id="invoice-due-date"
                :model-value="form.dueDate"
                :min="form.issueDate"
                :invalid="Boolean(errors.dueDate)"
                aria-describedby="invoice-due-date-feedback"
                data-testid="invoice-due-date"
                @update:model-value="
                  (value) => {
                    form.dueDate = value
                    dueDateTouched = true
                  }
                "
              />
              <FieldFeedback id="invoice-due-date-feedback" :error="errors.dueDate" wrap />
            </Field>

            <Field>
              <FieldLabel for="invoice-currency">Currency</FieldLabel>
              <Select
                :model-value="form.currency"
                @update:model-value="(value) => (form.currency = value as Currency)"
              >
                <SelectTrigger id="invoice-currency" data-testid="invoice-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent class="flex flex-col gap-base">
            <MotionRows>
              <div
                v-for="(item, index) in items"
                :key="item.id"
                class="flex flex-col gap-sm rounded-md border border-border p-base"
                data-invoice-line
                data-testid="invoice-item-row"
                role="group"
                aria-describedby="invoice-items-feedback"
              >
                <div class="flex items-start gap-sm">
                  <Input
                    v-model="item.title"
                    placeholder="Title"
                    class="flex-1"
                    :data-testid="`item-title-${index}`"
                  />
                  <Input
                    v-model="item.amount"
                    placeholder="0.00"
                    inputmode="decimal"
                    class="w-[120px]"
                    :data-testid="`item-amount-${index}`"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    :disabled="items.length === 1"
                    :data-testid="`item-remove-${index}`"
                    @click="removeItem(index, $event)"
                  >
                    <Trash2 class="size-4" />
                    <span class="sr-only">Remove item {{ index + 1 }}</span>
                  </Button>
                </div>
                <Textarea
                  v-model="item.description"
                  placeholder="Description (optional)"
                  rows="2"
                  :data-testid="`item-description-${index}`"
                />
              </div>
            </MotionRows>

            <FieldFeedback id="invoice-items-feedback" :error="errors.items" />

            <div class="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                data-testid="invoice-add-item"
                @click="items.push(blankItem())"
              >
                <Plus class="size-4" />
                Add item
              </Button>
              <span
                class="tabular-nums text-body-md font-semibold"
                data-testid="invoice-running-total"
              >
                <MoneyValue :amount="total" :currency="form.currency" motion="live" />
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <ClientDialog v-model:open="clientDialogOpen" :client="null" @saved="onClientCreated" />
  </div>
</template>
