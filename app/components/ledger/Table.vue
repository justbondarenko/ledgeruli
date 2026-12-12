<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { FileText, MoreHorizontal, Paperclip, Pencil, Trash2 } from '@lucide/vue'
import type { LedgerRecord } from '#shared/schemas/record'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { formatDate } from '#shared/utils/dates'
import MoneyValue from '@/components/MoneyValue.vue'

defineProps<{
  records: LedgerRecord[]
}>()

const emit = defineEmits<{
  (e: 'edit' | 'delete' | 'view', record: LedgerRecord): void
}>()
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-border bg-card">
    <Table class="text-base">
      <TableHeader>
        <TableRow>
          <TableHead class="w-[180px]">Date</TableHead>
          <TableHead class="w-[140px] text-right">Amount</TableHead>
          <TableHead class="w-[130px] text-right">NBG rate</TableHead>
          <TableHead class="w-[160px] text-right">Turnover GEL</TableHead>
          <TableHead class="min-w-[200px]">Notes</TableHead>
          <TableHead class="w-[100px] text-center">Files</TableHead>
          <TableHead class="w-[70px] text-right"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <MotionRows>
          <TableRow
            v-for="record in records"
            v-row-change="JSON.stringify([record.notes, record.amount, record.date, record.updatedAt])"
            :key="record.id"
            class="cursor-pointer transition-colors hover:bg-muted/50"
            data-testid="record-row"
            @click="emit('view', record)"
          >
            <TableCell class="whitespace-nowrap font-medium">{{ formatDate(record.date) }}</TableCell>
            <TableCell class="text-right tabular-nums font-medium">
              <MoneyValue :amount="record.amount" :currency="record.currency" />
            </TableCell>
            <TableCell class="text-right tabular-nums text-muted-foreground">
              <MoneyValue :amount="record.rate" currency="GEL" />
            </TableCell>
            <TableCell class="text-right tabular-nums font-semibold text-foreground">
              <MoneyValue :amount="record.gelAmount" currency="GEL" />
            </TableCell>
            <TableCell
              class="max-w-[240px] truncate text-muted-foreground"
              :title="record.notes || ''"
            >
              {{ record.notes || '—' }}
            </TableCell>
            <TableCell class="text-center">
              <span
                v-if="record.attachments.length > 0"
                class="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 tabular-nums text-xs text-muted-foreground"
              >
                <Paperclip class="size-3" />
                {{ record.attachments.length }}
              </span>
              <span v-else class="text-muted-foreground/40">—</span>
            </TableCell>
            <TableCell class="text-right" @click.stop>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" class="size-8 p-0" data-testid="record-menu-trigger">
                    <MoreHorizontal class="size-4" />
                    <span class="sr-only">Open menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <!-- Only a record created by marking an invoice paid has one. -->
                  <DropdownMenuItem
                    v-if="record.invoiceId"
                    data-testid="record-invoice-action"
                    @click="navigateTo(`/invoices/${record.invoiceId}`)"
                  >
                    <FileText class="mr-2 size-4" />
                    View invoice {{ record.invoiceNumber }}
                  </DropdownMenuItem>
                  <DropdownMenuItem data-testid="record-edit-action" @click="emit('edit', record)">
                    <Pencil class="mr-2 size-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    class="text-destructive focus:text-destructive"
                    data-testid="record-delete-action"
                    @click="emit('delete', record)"
                  >
                    <Trash2 class="mr-2 size-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        </MotionRows>
      </TableBody>
    </Table>
  </div>
</template>
