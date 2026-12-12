<script setup lang="ts">
import { vSegment } from '@/lib/segment'
import { Printer } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { InvoiceStatus } from '#shared/schemas/invoice'
import InvoiceDocument from '@/components/invoice/Document.vue'
import { sampleInvoice } from '@/components/invoice/sample'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

useHead({ title: 'Invoice template' })

const STATUSES: InvoiceStatus[] = ['draft', 'issued', 'paid', 'void']

const status = ref<InvoiceStatus>('draft')
const invoice = computed(() => sampleInvoice(status.value))

const printDocument = () => window.print()
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <PageHeader title="Invoice template" data-print-hide>
      <template #actions>
        <Tabs
          :model-value="status"
          @update:model-value="(value) => (status = value as InvoiceStatus)"
        >
          <TabsList v-segment class="group-data-horizontal/tabs:h-9">
            <TabsTrigger
              v-for="option in STATUSES"
              :key="option"
              :value="option"
              class="capitalize"
              :data-testid="`template-status-${option}`"
            >
              {{ option }}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button size="lg" variant="outline" data-testid="template-print" @click="printDocument">
          <Printer data-icon="inline-start" />
          Print
        </Button>
      </template>
    </PageHeader>

    <!--
      Sample data, not a real invoice: the layout can be reviewed and printed
      without anything being stored. The shell hides itself on paper, so what
      the print dialog shows is the document alone at A4.
    -->
    <div
      class="flex justify-center rounded-lg bg-muted p-base md:p-xl print:bg-transparent print:p-0"
    >
      <InvoiceDocument
        :invoice="invoice"
        provisional-number="INV-2026-0008"
        class="paper-preview"
      />
    </div>
  </div>
</template>
