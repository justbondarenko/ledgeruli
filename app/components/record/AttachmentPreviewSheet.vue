<script setup lang="ts">
import { computed } from 'vue'
import type { Attachment } from '#shared/schemas/record'
import { attachmentPreviewKind } from '#shared/utils/attachments'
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
const session = ref(0)
const state = ref<'waiting' | 'ready' | 'error'>('waiting')
const showProgress = useDelayedLoading(() => props.open && state.value === 'waiting')
let opener: HTMLElement | null = null
watch([() => props.open, previewUrl], ([open], previous) => {
  if (!open) return
  if (!previous?.[0]) {
    opener = document.activeElement as HTMLElement | null
    session.value++
  }
  state.value = 'waiting'
}, { immediate: true, flush: 'pre' })

function returnFocus(event: Event) {
  if (!opener?.isConnected || props.open) return
  event.preventDefault()
  opener.focus({ preventScroll: true })
}
</script>

<template>
  <Sheet :open="open" @update:open="emit('update:open', $event)">
    <SheetContent
      side="right"
      @close-auto-focus="returnFocus"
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

      <span role="status" class="sr-only">{{ showProgress ? 'Loading attachment…' : '' }}</span>
      <div
        class="preview-well relative"
        :aria-busy="state === 'waiting'"
        data-testid="attachment-preview-content"
      >
        <div v-if="showProgress" aria-hidden="true" class="absolute inset-0 flex items-center justify-center gap-sm motion-safe:motion-enter">
          <StatusIcon kind="data" class="size-6" />Loading attachment…
        </div>
        <p v-if="state === 'error'" role="alert" class="m-auto text-center text-destructive motion-safe:motion-enter">
          Preview unavailable. Download the file to open it.
        </p>
        <iframe
          v-else-if="previewUrl && attachment && kind === 'pdf'"
          :key="`${session}-${previewUrl}`"
          :class="state === 'ready' ? 'motion-safe:motion-enter' : 'invisible'"
          @load="state = 'ready'"
          @error="state = 'error'"
          :src="previewUrl"
          :title="`Preview of ${attachment.filename}`"
          class="size-full rounded-lg border border-border bg-background"
          data-testid="attachment-pdf-preview"
        />

        <div
          v-else-if="previewUrl && attachment && kind === 'image'"
          class="flex size-full items-center justify-center overflow-auto rounded-lg bg-muted/30 p-4"
        >
          <img
            :key="`${session}-${previewUrl}`"
            :src="previewUrl"
            :class="state === 'ready' ? 'motion-safe:motion-enter' : 'invisible'"
            @load="state = 'ready'"
            @error="state = 'error'"
            :alt="attachment.filename"
            class="max-h-full max-w-full object-contain"
            data-testid="attachment-image-preview"
          />
        </div>
      </div>

      <SheetFooter>
        <ActionButton
          action="download"
          label="Download"
          :download-href="downloadUrl"
          :disabled="!downloadUrl"
          variant="outline"
        />
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
