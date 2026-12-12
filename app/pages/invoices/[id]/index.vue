<script setup lang="ts">
import {
  ArrowLeft,
  Ban,
  BanknoteArrowDown,
  Copy,
  Pencil,
  Printer,
  Send,
  Table2,
  Trash2,
  Undo2,
} from '@lucide/vue'
import { useMediaQuery } from '@vueuse/core'
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'
import { showDeleteToast, showSuccessToast } from '@/lib/statusToast'
import type { Invoice } from '#shared/schemas/invoice'
import { canEdit, canTransition } from '#shared/utils/invoice'
import { formatDate } from '#shared/utils/dates'
import InvoiceDocumentView from '@/components/invoice/Document.vue'
import IssueDialog from '@/components/invoice/IssueDialog.vue'
import PayDialog from '@/components/invoice/PayDialog.vue'
import InvoiceStatusBadge from '@/components/invoice/StatusBadge.vue'
import VoidDialog from '@/components/invoice/VoidDialog.vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'

const route = useRoute()
const id = route.params.id as string

const { data: invoice, refresh } = await useFetch<Invoice>(`/api/invoices/${id}`)
if (!invoice.value) throw createError({ statusCode: 404, statusMessage: 'Invoice not found' })

// Reactive: issuing renames the invoice without a page load.
useHead({ title: computed(() => invoice.value?.number ?? 'Draft invoice') })

// A draft shows the number it would be issued with, the same as the editor does.
const { data: next } = invoice.value.number
  ? { data: ref<{ number: string } | null>(null) }
  : await useFetch<{ number: string }>('/api/invoice-number')

const narrow = useMediaQuery('(max-width: 639px)')

const deleting = ref(false)
const issuing = ref(false)
const paying = ref(false)
const unpaying = ref(false)
const voiding = ref(false)
const duplicating = ref(false)

const documentActions = computed(() => [
  {
    key: 'print',
    label: 'Download PDF',
    icon: Printer,
    run: () => navigateTo(`/invoices/${id}/print`),
  },
  { key: 'duplicate', label: 'Duplicate', icon: Copy, disabled: duplicating.value, run: duplicate },
  ...(invoice.value && canEdit(invoice.value.status)
    ? [
        { key: 'edit', label: 'Edit', icon: Pencil, run: () => navigateTo(`/invoices/${id}/edit`) },
        {
          key: 'delete',
          label: 'Delete',
          icon: Trash2,
          destructive: true,
          run: () => {
            deleting.value = true
          },
        },
      ]
    : []),
])

function apiMessage(error: unknown, fallback: string) {
  const payload = error as { data?: { data?: { error?: { message?: string } } } }
  return payload.data?.data?.error?.message ?? fallback
}

const confirmingDelete = ref(false)
async function confirmDelete() {
  confirmingDelete.value = true
  try {
    await $fetch(`/api/invoices/${id}`, { method: 'DELETE' })
    showDeleteToast('Draft deleted.')
    await navigateTo('/invoices')
  } catch (error) {
    toast.error(apiMessage(error, 'The invoice could not be deleted.'))
    deleting.value = false
  } finally {
    confirmingDelete.value = false
  }
}

const confirmingUnpay = ref(false)
async function confirmUnpay() {
  confirmingUnpay.value = true
  try {
    await $fetch(`/api/invoices/${id}/unpay`, { method: 'POST' })
    showSuccessToast('Payment undone, and the ledger record removed.')
    await refresh()
  } catch (error) {
    toast.error(apiMessage(error, 'The payment could not be undone.'))
  } finally {
    confirmingUnpay.value = false
    unpaying.value = false
  }
}

async function duplicate() {
  if (duplicating.value) return
  duplicating.value = true
  try {
    const copy = await $fetch<Invoice>(`/api/invoices/${id}/duplicate`, { method: 'POST' })
    showSuccessToast('Copied into a new draft.')
    await navigateTo(`/invoices/${copy.id}/edit`)
  } catch (error) {
    toast.error(apiMessage(error, 'The invoice could not be duplicated.'))
  } finally {
    duplicating.value = false
  }
}
</script>

<template>
  <div v-if="invoice" class="flex w-full flex-col gap-lg">
    <PageHeader :title="invoice.number ?? 'Draft invoice'" data-print-hide>
      <template #leading>
        <Button variant="ghost" size="icon-lg" @click="navigateTo('/invoices')">
          <ArrowLeft />
          <span class="sr-only">Back to invoices</span>
        </Button>
      </template>
      <template #badge>
        <InvoiceStatusBadge :invoice="invoice" />
      </template>
      <template #actions>
        <div class="flex flex-wrap items-center gap-2">
          <!-- Primary Lifecycle Action -->
          <Button
            v-if="invoice.status === 'draft'"
            size="lg"
            data-testid="invoice-issue"
            @click="issuing = true"
          >
            <Send data-icon="inline-start" />
            Issue
          </Button>

          <Button
            v-if="canTransition(invoice.status, 'paid')"
            size="lg"
            data-testid="invoice-pay"
            @click="paying = true"
          >
            <BanknoteArrowDown data-icon="inline-start" />
            Mark paid
          </Button>

          <Button
            v-if="invoice.status === 'paid'"
            size="lg"
            variant="destructive"
            data-testid="invoice-unpay"
            @click="unpaying = true"
          >
            <Undo2 data-icon="inline-start" />
            Undo payment
          </Button>

          <Button
            v-if="canTransition(invoice.status, 'void')"
            size="lg"
            variant="destructive"
            data-testid="invoice-void"
            @click="voiding = true"
          >
            <Ban data-icon="inline-start" />
            Void
          </Button>

          <DropdownMenu v-if="narrow">
            <ActionMenuTrigger
              expanded-label
              label="More actions"
              :pending="duplicating"
              pending-label="Duplicating invoice…"
              data-testid="invoice-more-actions"
            />
            <DropdownMenuContent align="end" class="min-w-[168px]">
              <DropdownMenuItem
                v-for="action in documentActions"
                :key="action.key"
                :disabled="action.disabled"
                :variant="action.destructive ? 'destructive' : 'default'"
                :data-testid="`invoice-${action.key}`"
                @select="action.run()"
              >
                <component :is="action.icon" />{{ action.label }}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div v-else role="group" aria-label="Document actions" class="flex flex-wrap gap-2">
            <template v-for="action in documentActions" :key="action.key">
              <ActionButton
                v-if="action.key === 'duplicate'"
                size="lg"
                variant="outline"
                :label="action.label"
                :icon="action.icon"
                :loading="duplicating"
                pending-label="Duplicating…"
                data-testid="invoice-duplicate"
                @click="action.run()"
              />
              <ActionButton
                v-else-if="action.key === 'print'"
                action="download"
                :label="action.label"
                size="lg"
                variant="outline"
                data-testid="invoice-print"
                @click="action.run()"
              />
              <Button
                v-else
                size="lg"
                :variant="action.destructive ? 'destructive' : 'outline'"
                :data-testid="`invoice-${action.key}`"
                @click="action.run()"
              >
                <component :is="action.icon" />{{ action.label }}
              </Button>
            </template>
          </div>
        </div>
      </template>
    </PageHeader>

    <div
      v-if="invoice.status === 'paid'"
      class="flex flex-wrap items-center justify-between gap-sm rounded-md border border-border bg-muted/50 p-base text-body-sm"
      data-print-hide
    >
      <span data-testid="invoice-paid-summary">
        Paid <MoneyValue
          motion="enter"
          :amount="invoice.paidAmount ?? '0'"
          :currency="invoice.paidCurrency ?? invoice.currency"
        /><span v-if="invoice.paidAt"> on {{ formatDate(invoice.paidAt.slice(0, 10)) }}</span
        >.
      </span>

      <Button
        v-if="invoice.recordId"
        variant="outline"
        size="sm"
        data-testid="invoice-record-link"
        @click="navigateTo(`/ledger?record=${invoice.recordId}`)"
      >
        <Table2 class="size-4" />
        View in ledger
      </Button>
      <!-- The record can be deleted from the ledger; the money still landed. -->
      <span v-else class="text-muted-foreground" data-testid="invoice-record-missing">
        Its ledger record has been deleted.
      </span>
    </div>

    <p
      v-if="invoice.voidReason"
      class="rounded-md border border-border bg-muted/50 p-base text-body-sm text-muted-foreground"
      data-testid="invoice-void-reason"
    >
      Voided: {{ invoice.voidReason }}
    </p>

    <div class="flex justify-center">
      <InvoiceDocumentView
        :invoice="invoice"
        :provisional-number="next?.number ?? null"
        class="paper-preview"
      />
    </div>

    <IssueDialog
      v-model:open="issuing"
      :invoice="invoice"
      :provisional-number="next?.number ?? null"
      @issued="refresh()"
    />

    <PayDialog v-model:open="paying" :invoice="invoice" @paid="refresh()" />

    <VoidDialog v-model:open="voiding" :invoice="invoice" @voided="refresh()" />

    <Dialog :open="unpaying" @update:open="(value) => (unpaying = value)">
      <DialogContent class="sm:max-w-[425px]" data-testid="unpay-dialog">
        <DialogHeader>
          <DangerTitle :pending="confirmingUnpay">Undo this payment?</DangerTitle>
          <DialogDescription>
            The ledger record for
            <MoneyValue
              :amount="invoice.paidAmount ?? '0'"
              :currency="invoice.paidCurrency ?? invoice.currency"
            />
            will be deleted and the invoice goes back to awaiting payment.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="gap-sm sm:gap-0">
          <ActionButton
            action="cancel"
            label="Cancel"
            variant="outline"
            :disabled="confirmingUnpay"
            @click="unpaying = false"
          />
          <ActionButton
            variant="destructive"
            label="Undo payment"
            :loading="confirmingUnpay"
            pending-label="Undoing…"
            data-testid="confirm-unpay"
            @click="confirmUnpay"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="deleting" @update:open="(value) => (deleting = value)">
      <DialogContent class="sm:max-w-[425px]" data-testid="delete-invoice-dialog">
        <DialogHeader>
          <DangerTitle :pending="confirmingDelete">Delete draft</DangerTitle>
          <DialogDescription>
            Delete this draft for {{ invoice.client.legalName }}? It has no number yet, so nothing
            in the sequence is lost.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="gap-sm sm:gap-0">
          <ActionButton
            action="cancel"
            label="Cancel"
            variant="outline"
            :disabled="confirmingDelete"
            @click="deleting = false"
          />
          <ActionButton
            variant="destructive"
            action="delete"
            label="Delete"
            :loading="confirmingDelete"
            pending-label="Deleting…"
            data-testid="confirm-delete-invoice"
            @click="confirmDelete"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
