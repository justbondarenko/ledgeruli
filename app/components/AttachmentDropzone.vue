<script setup lang="ts">
import { Upload } from '@lucide/vue'
import { toast } from 'vue-sonner'

const props = defineProps<{
  count: number
  disabled?: boolean
  uploading?: boolean
  immediate?: boolean
  inputId?: string
  feedbackId?: string
  invalid?: boolean
}>()
const emit = defineEmits<{ files: [files: File[]] }>()
const input = ref<HTMLInputElement>()
const hintId = useId()
const dragging = ref(false)
const full = computed(() => props.count >= 10)
const blocked = computed(() => props.disabled || props.uploading || full.value)
const prompt = computed(() => {
  if (full.value) return 'File limit reached'
  if (dragging.value && !blocked.value) return props.immediate ? 'Release to upload' : 'Release to attach'
  return props.immediate ? 'Drop files to upload' : 'Drop files here'
})

function select(files: FileList | null) {
  if (blocked.value || !files?.length) return
  emit('files', Array.from(files))
}

function browse(event: Event) {
  const picker = event.currentTarget as HTMLInputElement
  select(picker.files)
  picker.value = ''
}

function dragOver(event: DragEvent) {
  const transfer = event.dataTransfer
  if (!transfer?.types.includes('Files')) return
  event.preventDefault()
  transfer.dropEffect = blocked.value ? 'none' : 'copy'
  dragging.value = !blocked.value
}

function leave(event: DragEvent) {
  const zone = event.currentTarget as HTMLElement
  if (event.relatedTarget instanceof Node && zone.contains(event.relatedTarget)) return
  dragging.value = false
}

function drop(event: DragEvent) {
  dragging.value = false
  const transfer = event.dataTransfer
  if (!transfer || blocked.value) return
  if (Array.from(transfer.items ?? []).some(item => item.webkitGetAsEntry?.()?.isDirectory)) {
    toast.error('Drop individual files instead of folders.')
    return
  }
  select(transfer.files)
}
</script>

<template>
  <div
    class="attachment-dropzone flex flex-wrap items-center justify-between gap-sm rounded-md border border-dashed border-input px-md py-2.5"
    :data-dragging="dragging && !blocked"
    @dragenter="dragOver"
    @dragover="dragOver"
    @dragleave="leave"
    @drop.prevent.stop="drop"
  >
    <div class="grid gap-0.5">
      <span class="text-body-sm font-medium">{{ prompt }}</span>
      <span :id="hintId" role="status" class="text-xs text-muted-foreground">
        {{ count }}/10 files · 10 MB max each
      </span>
    </div>
    <ActionButton
      :label="immediate ? 'Upload file' : count ? 'Add more files' : 'Browse files'"
      :icon="Upload"
      variant="outline"
      size="sm"
      :loading="uploading"
      :pending-label="immediate ? 'Uploading…' : undefined"
      :disabled="disabled || full"
      :aria-describedby="[hintId, feedbackId].filter(Boolean).join(' ')"
      :aria-invalid="invalid || undefined"
      data-testid="choose-attachments-button"
      @click="input?.click()"
    />
    <input
      :id="inputId"
      ref="input"
      type="file"
      multiple
      hidden
      :aria-invalid="invalid || undefined"
      :disabled="blocked"
      @change="browse"
    />
  </div>
</template>

<style scoped>
.attachment-dropzone {
  transition: background-color var(--motion-control), border-color var(--motion-control),
    color var(--motion-control);
}
.attachment-dropzone[data-dragging='true'] {
  background-color: var(--accent);
  border-color: var(--ring);
  color: var(--accent-foreground);
}
</style>
