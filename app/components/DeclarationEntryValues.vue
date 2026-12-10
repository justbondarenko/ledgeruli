<script setup lang="ts">
import { Check, Copy, PictureInPicture2 } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { computed, onMounted, onScopeDispose, ref, shallowRef } from 'vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const props = defineProps<{
  period: string
  fields: { number: string; amount: string; note: string }[]
  field15: { before: string; after: string } | null
}>()

const declarationFields = computed(() => {
  if (!props.field15) return props.fields
  return [
    {
      number: '15',
      amount: `₾ ${props.field15.before}`,
      note: 'Tick Autofill before entering Field 20',
    },
    ...props.fields,
  ]
})

type DocumentPictureInPicture = {
  requestWindow(options: { width: number; height: number }): Promise<Window>
}

const pictureInPicture = shallowRef<DocumentPictureInPicture>()
const valuesWindow = shallowRef<Window | null>(null)
const opening = ref(false)
const windowError = ref('')
const copyError = ref('')
const copiedKey = ref('')
let disposed = false
let copyTimer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  if (window === window.top) {
    pictureInPicture.value = (
      window as Window & { documentPictureInPicture?: DocumentPictureInPicture }
    ).documentPictureInPicture
  }
})

function closeValuesWindow() {
  const opened = valuesWindow.value
  valuesWindow.value = null
  opened?.close()
}

useEventListener('pagehide', closeValuesWindow)
onScopeDispose(() => {
  disposed = true
  closeValuesWindow()
  clearTimeout(copyTimer)
})

async function openValuesWindow() {
  if (opening.value || valuesWindow.value) return
  opening.value = true
  windowError.value = ''
  copyError.value = ''
  let opened: Window | null = null
  try {
    opened = pictureInPicture.value
      ? await pictureInPicture.value.requestWindow({ width: 420, height: 540 })
      : window.open('', '_blank', 'popup,width=420,height=540')
    if (!opened) {
      windowError.value = 'Allow pop-ups for Ledgeruli and try again.'
      return
    }
    if (disposed) {
      opened.close()
      return
    }

    const popupDocument = opened.document
    popupDocument.title = `Ledgeruli · ${props.period}`
    popupDocument.documentElement.lang = document.documentElement.lang
    popupDocument.documentElement.className = document.documentElement.className
    for (const style of document.querySelectorAll('style, link[rel="stylesheet"]')) {
      const copy = style.cloneNode(true)
      if (style instanceof HTMLLinkElement && copy instanceof HTMLLinkElement)
        copy.href = style.href
      popupDocument.head.append(copy)
    }
    popupDocument.body.className = 'bg-card text-card-foreground'
    opened.addEventListener(
      'pagehide',
      () => {
        if (valuesWindow.value === opened) valuesWindow.value = null
      },
      { once: true },
    )
    valuesWindow.value = opened
  } catch {
    opened?.close()
    windowError.value = 'The values window could not open. Try again.'
  } finally {
    opening.value = false
  }
}

async function copyText(key: string, value: string, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement
  const clipboard = button.ownerDocument.defaultView?.navigator.clipboard
  copyError.value = ''
  try {
    if (!clipboard) throw new Error('Clipboard unavailable')
    await clipboard.writeText(value)
    copiedKey.value = key
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copiedKey.value = ''
    }, 2000)
  } catch {
    copiedKey.value = ''
    copyError.value = 'Could not copy. Select the amount and copy it manually.'
  }
}
</script>

<template>
  <Card v-if="valuesWindow">
    <CardHeader>
      <div class="flex flex-wrap items-center justify-between gap-sm">
        <CardTitle>Declaration fields</CardTitle>
        <Button variant="outline" @click="closeValuesWindow">Return values to page</Button>
      </div>
    </CardHeader>
    <CardContent>
      <p class="text-label-md text-muted-foreground">The values are open in a separate window.</p>
    </CardContent>
  </Card>

  <Teleport :to="valuesWindow?.document.body ?? 'body'" :disabled="!valuesWindow">
    <Card class="gap-0" :class="{ 'rounded-none ring-0': valuesWindow }">
      <CardHeader class="border-b border-border">
        <div class="flex flex-wrap items-center justify-between gap-sm">
          <div>
            <CardTitle>Declaration fields</CardTitle>
            <p v-if="valuesWindow" class="text-label-md text-muted-foreground">{{ period }}</p>
          </div>
          <Button
            v-if="!valuesWindow"
            variant="outline"
            :disabled="opening"
            @click="openValuesWindow"
          >
            <PictureInPicture2 class="size-4" />
            {{ pictureInPicture ? 'Float values' : 'Open values window' }}
          </Button>
        </div>
        <p v-if="windowError" role="status" class="text-label-md text-destructive">
          {{ windowError }}
        </p>
      </CardHeader>
      <CardContent class="declaration-values-table p-0">
        <Table>
          <TableCaption class="sr-only">Declaration fields</TableCaption>
          <TableHeader>
            <TableRow class="bg-muted/50">
              <TableHead scope="col" class="w-px"> Field </TableHead>
              <TableHead scope="col">Description</TableHead>
              <TableHead scope="col" class="w-px text-right"> Amount </TableHead>
              <TableHead scope="col" class="w-px"><span class="sr-only">Copy</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody
            v-for="field in declarationFields"
            :key="field.number"
            :data-testid="`assistant-field-${field.number}`"
            class="border-b border-border last:border-b-0"
          >
            <TableRow class="border-0 hover:bg-transparent">
              <th
                scope="rowgroup"
                class="px-3.5 py-2 text-left align-baseline font-medium tabular-nums"
              >
                {{ field.number }}
              </th>
              <TableCell class="align-baseline whitespace-normal text-muted-foreground">
                <span :class="{ 'font-medium text-foreground': field.number === '15' }">
                  {{ field.note }}
                </span>
              </TableCell>
              <TableCell class="text-right align-baseline">
                <span
                  class="text-sm font-semibold tabular-nums min-[361px]:text-base"
                  :data-testid="field.number === '15' ? 'assistant-field-15-before' : undefined"
                >
                  {{ field.amount }}
                </span>
              </TableCell>
              <TableCell class="declaration-values-copy text-right align-top">
                <Button
                  v-if="field.number !== '15'"
                  variant="ghost"
                  size="icon-sm"
                  :title="`Copy Field ${field.number}`"
                  :data-testid="`assistant-copy-${field.number}`"
                  @click="copyText(field.number, field.amount, $event)"
                >
                  <Check v-if="copiedKey === field.number" class="text-success" />
                  <Copy v-else />
                </Button>
              </TableCell>
            </TableRow>
            <TableRow
              v-if="field15 && (field.number === '15' || field.number === '20')"
              class="hover:bg-transparent"
            >
              <td />
              <TableCell
                colspan="3"
                class="declaration-values-recheck whitespace-normal text-muted-foreground"
              >
                <template v-if="field.number === '15'">
                  RS.ge fills Field 15 with the income you already reported in earlier declarations
                  this year. Compare it with the ledger amount shown here.
                </template>
                <template v-else>
                  After you enter this amount, RS.ge adds it to the earlier total. Recheck Field 15
                  against the expected
                  <strong
                    class="font-semibold whitespace-nowrap tabular-nums text-foreground"
                    data-testid="assistant-field-15-after"
                    >₾ {{ field15.after }}</strong
                  >.
                </template>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
      <p v-if="copyError" role="status" class="mt-2 px-base text-label-md text-destructive">
        {{ copyError }}
      </p>
    </Card>
  </Teleport>
</template>

<style scoped>
.declaration-values-table :deep([data-slot='table-head']) {
  height: 36px;
}

.declaration-values-table :deep([data-slot='table-cell']) {
  padding-block: 8px;
}

.declaration-values-table :deep(.declaration-values-copy) {
  padding-block: 4px;
}

.declaration-values-table :deep(.declaration-values-recheck) {
  padding-block: 0 12px;
  font-size: var(--text-label-md);
}
@media (max-width: 480px) {
  .declaration-values-table :deep(:is(th, td)) {
    padding-inline: 8px;
  }
}

@media (max-width: 360px) {
  .declaration-values-table {
    padding-inline: 8px;
  }

  .declaration-values-table :deep(:is(th, td)) {
    padding-inline: 6px;
  }
}
</style>
