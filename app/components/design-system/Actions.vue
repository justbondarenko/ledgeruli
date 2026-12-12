<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { Copy, Download, Save } from '@lucide/vue'
import { useTimeoutFn } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { showSuccessToast } from '@/lib/statusToast'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const mode = ref('delayed')
const { copied, copy } = useCopy()

function chooseMode(value: unknown) {
  if (value === 'instant' || value === 'delayed' || value === 'failure') mode.value = value
}

function sample(message: string, inlineResult = false) {
  const completed = ref(0)
  const fail = ref(false)
  const { start, isPending } = useTimeoutFn(
    () => {
      if (fail.value) {
        toast.error('Sample action failed. Try again.')
        return
      }
      completed.value++
      if (inlineResult) toast(message)
      else showSuccessToast(message)
    },
    () => (mode.value === 'instant' ? 50 : 1200),
    { immediate: false },
  )
  return reactive({
    pending: isPending,
    completed,
    run() {
      if (isPending.value) return
      fail.value = mode.value === 'failure'
      start()
    },
  })
}

const save = sample('Sample record saved.')
const send = sample('Sample reminder sent.', true)
const remove = sample('Sample attachment removed.', true)
const discard = sample('Sample draft deleted.', true)
const rows = ['Website design', 'Brand guidelines'].map((name) => ({
  name,
  action: sample(`Copied ${name} into a new draft.`),
}))
</script>

<template>
  <div class="flex flex-col gap-base rounded-xl border bg-card p-base">
    <div class="flex flex-wrap items-center justify-between gap-md">
      <h3 class="font-medium">Action feedback</h3>
      <ToggleGroup v-segment
        type="single"
        variant="outline"
        class="flex-wrap"
        aria-label="Sample action response"
        :model-value="mode"
        @update:model-value="chooseMode"
      >
        <ToggleGroupItem value="instant">50 ms</ToggleGroupItem>
        <ToggleGroupItem value="delayed">1.2 s</ToggleGroupItem>
        <ToggleGroupItem value="failure">Failure</ToggleGroupItem>
      </ToggleGroup>
    </div>
    <div class="flex flex-wrap items-center gap-sm">
      <ActionButton
        label="Save record"
        :icon="Save"
        :loading="save.pending"
        pending-label="Saving…"
        @click="save.run"
      />
      <ActionButton
        variant="outline"
        action="send"
        :completed="send.completed"
        label="Send test"
        :loading="send.pending"
        pending-label="Sending…"
        @click="send.run"
      />
      <ActionButton
        variant="destructive"
        action="delete"
        :completed="discard.completed"
        label="Delete draft"
        :loading="discard.pending"
        pending-label="Deleting…"
        @click="discard.run"
      />
      <ActionButton
        variant="ghost"
        size="icon"
        icon-only
        action="delete"
        :completed="remove.completed"
        label="Remove sample attachment"
        title="Remove sample attachment"
        :loading="remove.pending"
        pending-label="Removing attachment…"
        @click="remove.run"
      />
    </div>
    <div class="flex flex-wrap items-center gap-sm">
      <ActionButton action="cancel" label="Cancel" variant="outline" />
      <ActionButton
        action="download"
        download-href="/sample-receipt.pdf"
        label="Download sample"
        variant="outline"
      />
      <CopyButton
        label="Copy 3245.40"
        :copied="copied"
        variant="outline"
        @click="copy('3245.40').catch(() => toast.error('Clipboard unavailable.'))"
      />
    </div>
    <ul class="divide-y border-y">
      <li v-for="row in rows" :key="row.name" class="flex items-center justify-between gap-sm py-xs">
        <span>{{ row.name }}</span>
        <DropdownMenu>
          <ActionMenuTrigger
            :label="`Actions for ${row.name}`"
            :pending="row.action.pending"
            :pending-label="`Duplicating ${row.name}…`"
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem @select="row.action.run()"><Copy />Duplicate</DropdownMenuItem>
            <DropdownMenuItem as-child>
              <a href="/sample-receipt.pdf" download><Download />Download PDF</a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </li>
    </ul>
    <p class="text-body-sm text-muted-foreground">
      The response setting applies to Save, Send, Delete, Remove and Duplicate.
      Cancel previews dismissal. Download saves a sample PDF and Copy writes 3245.40 to the clipboard.
    </p>
  </div>
</template>
