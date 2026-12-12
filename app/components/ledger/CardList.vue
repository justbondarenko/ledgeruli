<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { FileText, Paperclip, Pencil, Trash2 } from '@lucide/vue'
import type { LedgerRecord } from '#shared/schemas/record'
import MoneyValue from '@/components/MoneyValue.vue'
import { formatDate } from '#shared/utils/dates'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'

defineProps<{
  records: LedgerRecord[]
}>()

const emit = defineEmits<{
  (e: 'edit' | 'delete' | 'view', record: LedgerRecord): void
}>()
</script>

<template>
  <div class="flex flex-col gap-base" data-testid="ledger-cards">
    <MotionRows>
      <Card
        v-for="record in records"
        v-row-change="JSON.stringify([record.notes, record.amount, record.date, record.updatedAt])"
        :key="record.id"
        class="border border-border shadow-none cursor-pointer hover:border-foreground/30 transition-colors"
        data-testid="record-card"
        @click="emit('view', record)"
      >
        <CardHeader>
          <div class="flex items-center justify-between">
            <span class="text-body-sm font-semibold text-foreground">{{
              formatDate(record.date)
            }}</span>
            <span class="tabular-nums font-bold text-foreground text-body-md">
              <MoneyValue :amount="record.gelAmount" currency="GEL" />
            </span>
          </div>
        </CardHeader>
        <CardContent class="flex flex-col gap-1 text-body-sm">
          <div class="flex items-center justify-between text-muted-foreground">
            <span>Amount</span>
            <span class="tabular-nums text-foreground">
              <MoneyValue :amount="record.amount" :currency="record.currency" />
            </span>
          </div>
          <div class="flex items-center justify-between text-muted-foreground">
            <span>NBG rate</span>
            <span class="tabular-nums text-muted-foreground"
              ><MoneyValue :amount="record.rate" currency="GEL"
            /></span>
          </div>
          <div v-if="record.notes" class="mt-1 text-muted-foreground">
            {{ record.notes }}
          </div>
          <div
            v-if="record.attachments.length > 0"
            class="mt-1 flex items-center gap-1 tabular-nums text-xs text-muted-foreground"
          >
            <Paperclip class="size-3" />
            <span
              >{{ record.attachments.length }} attachment{{
                record.attachments.length === 1 ? '' : 's'
              }}</span
            >
          </div>
        </CardContent>
        <CardFooter
          class="flex items-center justify-end gap-sm border-t border-border pt-2"
          @click.stop
        >
          <Button
            v-if="record.invoiceId"
            variant="outline"
            size="sm"
            data-testid="card-invoice-button"
            @click="navigateTo(`/invoices/${record.invoiceId}`)"
          >
            <FileText class="mr-1 size-3.5" />
            Invoice
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="card-edit-button"
            @click="emit('edit', record)"
          >
            <Pencil class="mr-1 size-3.5" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="sm"
            data-testid="card-delete-button"
            @click="emit('delete', record)"
          >
            <Trash2 class="mr-1 size-3.5" />
            Delete
          </Button>
        </CardFooter>
      </Card>
    </MotionRows>
  </div>
</template>
