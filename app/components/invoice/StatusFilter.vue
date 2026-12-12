<script setup lang="ts">
import type { InvoiceStatus } from '#shared/schemas/invoice'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const status = defineModel<InvoiceStatus | 'all'>({ required: true })
</script>

<template>
  <Select
    :model-value="status"
    @update:model-value="(value) => (status = value as InvoiceStatus | 'all')"
  >
    <SelectTrigger
      class="w-[160px] data-[size=default]:h-9"
      aria-label="Filter by invoice status"
      :data-filtered="status !== 'all'"
      data-testid="invoice-status-filter"
    >
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        <SelectItem value="all">All statuses</SelectItem>
        <SelectItem value="draft">Draft</SelectItem>
        <SelectItem value="issued">Issued</SelectItem>
        <SelectItem value="paid">Paid</SelectItem>
        <SelectItem value="void">Void</SelectItem>
      </SelectGroup>
    </SelectContent>
  </Select>
</template>
