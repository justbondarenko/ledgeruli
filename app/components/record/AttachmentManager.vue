<script setup lang="ts">
import { Download, Eye, Loader2, Trash2, Upload } from '@lucide/vue'
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import type { Attachment } from '#shared/schemas/record'
import { canPreviewAttachment } from '#shared/utils/attachments'
import AttachmentPreviewSheet from '@/components/record/AttachmentPreviewSheet.vue'
import { Button } from '@/components/ui/button'

const props = defineProps<{
  recordId: string
  attachments: Attachment[]
}>()

const emit = defineEmits<{
  (e: 'changed'): void
}>()

const uploading = ref(false)
const deletingId = ref<string | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const previewAttachment = ref<Attachment | null>(null)
const previewOpen = ref(false)

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function handleUpload(e: Event) {
  const target = e.target as HTMLInputElement
  const files = Array.from(target.files ?? [])
  if (files.length === 0) return

  if (props.attachments.length + files.length > 10) {
    toast.error('Cannot exceed 10 attachments per record.')
    target.value = ''
    return
  }

  const oversized = files.find((f) => f.size > 10 * 1024 * 1024)
  if (oversized) {
    toast.error(`${oversized.name} exceeds the 10 MB limit.`)
    target.value = ''
    return
  }

  uploading.value = true
  try {
    const body = new FormData()
    for (const f of files) {
      body.append('attachments', f)
    }
    await $fetch(`/api/records/${props.recordId}/attachments`, {
      method: 'POST',
      body,
    })
    toast.success('Attachments uploaded.')
    emit('changed')
  } catch (err: unknown) {
    const msg = (err as { data?: { error?: { message?: string } } })?.data?.error?.message
    toast.error(msg || 'Failed to upload attachments.')
  } finally {
    uploading.value = false
    target.value = ''
  }
}

async function removeAttachment(id: string) {
  if (deletingId.value) return
  deletingId.value = id
  try {
    await $fetch(`/api/attachments/${id}`, { method: 'DELETE' })
    toast.success('Attachment removed.')
    emit('changed')
  } catch {
    toast.error('Failed to delete attachment.')
  } finally {
    deletingId.value = null
  }
}

function openPreview(attachment: Attachment) {
  previewAttachment.value = attachment
  previewOpen.value = true
}
</script>

<template>
  <div class="flex flex-col gap-sm">
    <div class="flex items-center justify-between">
      <span class="text-body-sm font-medium">Attachments ({{ attachments.length }}/10)</span>
      <Button
        type="button"
        variant="outline"
        :disabled="uploading || attachments.length >= 10"
        @click="fileInput?.click()"
      >
        <Loader2 v-if="uploading" class="animate-spin" data-icon="inline-start" />
        <Upload v-else data-icon="inline-start" />
        Upload file
      </Button>
      <input ref="fileInput" type="file" multiple class="hidden" @change="handleUpload" />
    </div>

    <div v-if="attachments.length === 0" class="text-body-sm text-muted-foreground italic py-1">
      No attachments.
    </div>

    <ul v-else class="divide-y divide-border border border-border rounded-md">
      <li
        v-for="att in attachments"
        :key="att.id"
        class="flex items-center justify-between px-sm py-xs text-body-sm"
      >
        <div class="flex min-w-0 flex-1 flex-col pr-2">
          <span class="truncate font-medium">{{ att.filename }}</span>
          <span class="text-muted-foreground">{{ formatBytes(att.size) }}</span>
        </div>
        <div class="flex items-center gap-xs shrink-0">
          <Button
            v-if="canPreviewAttachment(att.contentType)"
            type="button"
            variant="ghost"
            size="icon"
            title="Preview attachment"
            aria-label="Preview attachment"
            data-testid="attachment-manager-preview"
            @click="openPreview(att)"
          >
            <Eye />
          </Button>
          <Button as-child variant="ghost" size="icon">
            <a
              :href="`/api/attachments/${att.id}`"
              download
              title="Download attachment"
              aria-label="Download attachment"
            >
              <Download />
            </a>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="text-muted-foreground hover:text-destructive"
            :disabled="deletingId === att.id"
            title="Delete attachment"
            aria-label="Delete attachment"
            @click="removeAttachment(att.id)"
          >
            <Loader2 v-if="deletingId === att.id" class="animate-spin" />
            <Trash2 v-else />
          </Button>
        </div>
      </li>
    </ul>

    <AttachmentPreviewSheet v-model:open="previewOpen" :attachment="previewAttachment" />
  </div>
</template>
