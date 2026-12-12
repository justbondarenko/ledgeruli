<script setup lang="ts">
import { Download } from '@lucide/vue'
import { computed } from 'vue'
import type { Attachment } from '#shared/schemas/record'
import { attachmentPreviewKind } from '#shared/utils/attachments'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

const props = defineProps<{
  open: boolean
  attachment: Attachment | null
  sourceUrl?: string
}>()

const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
}>()

const kind = computed(() =>
  props.attachment ? attachmentPreviewKind(props.attachment.contentType) : null,
)
const previewUrl = computed(
  () =>
    props.sourceUrl ??
    (props.attachment ? `/api/attachments/${props.attachment.id}?preview=1` : ''),
)
const downloadUrl = computed(
  () => props.sourceUrl ?? (props.attachment ? `/api/attachments/${props.attachment.id}` : ''),
)
</script>

<template>
  <Sheet :open="open" @update:open="emit('update:open', $event)">
    <SheetContent
      side="right"
      class="data-[side=right]:w-full data-[side=right]:sm:max-w-[48rem]"
      data-testid="attachment-preview-sheet"
    >
      <SheetHeader class="min-w-0 pr-12">
        <SheetTitle class="truncate" :title="attachment?.filename">
          {{ attachment?.filename }}
        </SheetTitle>
        <SheetDescription>
          {{ kind === 'pdf' ? 'PDF preview' : 'Image preview' }}
        </SheetDescription>
      </SheetHeader>

      <div class="preview-well" data-testid="attachment-preview-content">
        <iframe
          v-if="attachment && kind === 'pdf'"
          :src="previewUrl"
          :title="`Preview of ${attachment.filename}`"
          class="size-full rounded-lg border border-border bg-background"
          data-testid="attachment-pdf-preview"
        />

        <div
          v-else-if="attachment && kind === 'image'"
          class="flex size-full items-center justify-center overflow-auto rounded-lg bg-muted/30 p-4"
        >
          <img
            :src="previewUrl"
            :alt="attachment.filename"
            class="max-h-full max-w-full object-contain"
            data-testid="attachment-image-preview"
          />
        </div>
      </div>

      <SheetFooter>
        <Button as-child variant="outline">
          <a :href="downloadUrl" download>
            <Download data-icon="inline-start" />
            Download
          </a>
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
