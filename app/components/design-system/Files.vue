<script setup lang="ts">
import { showDeleteToast } from '@/lib/statusToast'
import { Paperclip, Upload } from '@lucide/vue'
import { useTimeoutFn } from '@vueuse/core'
import { toast } from 'vue-sonner'

const files = ref([{ id: 1, name: 'November statement.pdf' }])
let next = 2
const removing = ref<number>()
function previewFiles(selected: File[]) {
  if (files.value.length + selected.length > 10) return toast.error('Choose no more than 10 files.')
  if (selected.some(file => file.size > 10 * 1024 * 1024)) return toast.error('Each file must be 10 MB or smaller.')
  files.value.push(...selected.map(file => ({ id: next++, name: file.name })))
}
const { isPending: uploading, start: add } = useTimeoutFn(() => {
  files.value.push({ id: next++, name: 'International payment receipt and account statement for November.pdf' })
}, 900, { immediate: false })
const { start: remove } = useTimeoutFn(() => {
  files.value = files.value.filter((file) => file.id !== removing.value)
  removing.value = undefined
  showDeleteToast('Sample file removed.')
}, 900, { immediate: false })
</script>

<template>
  <div class="flex min-w-0 flex-col gap-sm">
    <p class="text-body-sm text-muted-foreground">Try dropping files here. Only filenames appear in this preview and nothing is uploaded.</p>
    <AttachmentDropzone :count="files.length" :disabled="uploading" @files="previewFiles" />
    <ActionButton
      class="self-start" :icon="Upload" variant="outline" label="Add sample file"
      :disabled="files.length >= 10"
      :loading="uploading" pending-label="Uploading…" @click="add()"
    />
    <MotionRows tag="ul" class="divide-y rounded-lg border empty:hidden">
      <li v-for="file in files" :key="file.id" class="flex items-center gap-sm p-sm">
        <Paperclip class="size-4 shrink-0" />
        <span class="min-w-0 flex-1 truncate">{{ file.name }}</span>
        <ActionButton
          action="delete" icon-only size="icon" variant="ghost" label="Remove sample file"
          :disabled="removing != null" :loading="removing === file.id" pending-label="Removing…"
          @click="removing = file.id; remove()"
        />
      </li>
    </MotionRows>
  </div>
</template>
