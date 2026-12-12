<script setup lang="ts">
import { Download, Eye, Paperclip, Pencil, Trash2 } from '@lucide/vue'
import { ref } from 'vue'
import type { Attachment, LedgerRecord } from '#shared/schemas/record'
import { canPreviewAttachment } from '#shared/utils/attachments'
import { formatCurrency } from '#shared/utils/currency'
import { formatDate } from '#shared/utils/dates'
import AttachmentPreviewSheet from '@/components/record/AttachmentPreviewSheet.vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

defineProps<{
  open: boolean
  record: LedgerRecord | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'edit' | 'delete', record: LedgerRecord): void
}>()

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const previewAttachment = ref<Attachment | null>(null)
const previewOpen = ref(false)

function openPreview(attachment: Attachment) {
  previewAttachment.value = attachment
  previewOpen.value = true
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="record-details sm:max-w-[460px]" data-testid="view-dialog">
      <DialogHeader>
        <DialogTitle>Record Details</DialogTitle>
        <DialogDescription class="sr-only"
          >View income entry breakdown and details</DialogDescription
        >
      </DialogHeader>

      <template v-if="record">
        <div class="flex min-w-0 flex-col gap-4">
          <!-- Hero Header -->
          <div class="record-value">
            <span class="font-medium uppercase tracking-wider">
              {{ formatDate(record.date) }}
            </span>
            <div class="text-4xl font-medium tracking-tight tabular-nums">
              <MoneyValue :amount="record.gelAmount" currency="GEL" motion="enter" />
            </div>
          </div>

          <!-- Inset Breakdown Card (Matching Reference Card) -->
          <div
            class="p-4 rounded-xl bg-muted/40 border border-border/60 flex flex-col gap-4 text-base"
          >
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Original Amount</span>
              <span class="tabular-nums text-foreground font-medium">
                {{ formatCurrency(record.amount, record.currency) }}
              </span>
            </div>

            <div class="flex items-center justify-between text-muted-foreground">
              <span>NBG Exchange Rate</span>
              <span class="tabular-nums text-foreground font-medium">
                1 {{ record.currency }} = {{ formatCurrency(record.rate, 'GEL') }}
              </span>
            </div>

            <div class="flex items-center justify-between text-muted-foreground">
              <span>Rate Valid From</span>
              <span class="text-foreground">
                {{ formatDate(record.rateValidFrom) }}
              </span>
            </div>

            <div class="border-t border-border/80" />

            <div class="flex items-center justify-between">
              <span class="font-medium text-foreground">Total in GEL</span>
              <span class="tabular-nums font-bold text-foreground text-base">
                {{ formatCurrency(record.gelAmount, 'GEL') }}
              </span>
            </div>
          </div>

          <!-- Notes if present -->
          <div v-if="record.notes" class="flex flex-col gap-1 text-sm">
            <span class="font-medium text-muted-foreground">Notes</span>
            <p
              class="p-3 bg-muted/20 border border-border/50 rounded-lg text-foreground whitespace-pre-wrap leading-relaxed"
            >
              {{ record.notes }}
            </p>
          </div>

          <!-- Attachments if present -->
          <div v-if="record.attachments.length > 0" class="flex min-w-0 flex-col gap-2 text-xs">
            <span class="font-medium text-muted-foreground">
              Attachments ({{ record.attachments.length }})
            </span>
            <ul
              class="min-w-0 divide-y divide-border/60 border border-border/60 rounded-lg overflow-hidden bg-background"
            >
              <li
                v-for="att in record.attachments"
                :key="att.id"
                class="flex min-w-0 flex-col gap-1 px-3 py-2 text-xs sm:flex-row sm:items-center"
                data-testid="attachment-row"
              >
                <div class="flex min-w-0 flex-1 items-center gap-2 pr-2">
                  <Paperclip class="size-3.5 shrink-0 text-muted-foreground" />
                  <span
                    class="min-w-0 flex-1 truncate font-medium text-foreground"
                    :title="att.filename"
                    data-testid="attachment-filename"
                    >{{ att.filename }}</span
                  >
                  <span class="text-muted-foreground shrink-0">({{ formatBytes(att.size) }})</span>
                </div>
                <div class="flex shrink-0 items-center gap-1 self-end">
                  <Button
                    v-if="canPreviewAttachment(att.contentType)"
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="attachment-preview-trigger"
                    @click="openPreview(att)"
                  >
                    <Eye data-icon="inline-start" />
                    Preview
                  </Button>
                  <Button as-child variant="ghost" size="sm">
                    <a :href="`/api/attachments/${att.id}`" download>
                      <Download data-icon="inline-start" />
                      Download
                    </a>
                  </Button>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </template>

      <DialogFooter v-if="record" class="sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          class="text-destructive hover:text-destructive hover:bg-destructive/10"
          @click="emit('delete', record)"
        >
          <Trash2 data-icon="inline-start" />
          Delete
        </Button>

        <Button type="button" @click="emit('edit', record)">
          <Pencil data-icon="inline-start" />
          Edit record
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <AttachmentPreviewSheet v-model:open="previewOpen" :attachment="previewAttachment" />
</template>
