<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { ClipboardCheck, FileCheck2 } from '@lucide/vue'
import { computed } from 'vue'
import { formatDate, formatPeriod } from '#shared/utils/dates'
import EmptyState from '@/components/EmptyState.vue'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

useHead({ title: 'Filed declarations' })

const { filings: request, returnToFile, today, month } = useFilingCalendar()
const { data, status, error, refresh } = request
await refresh({ dedupe: 'defer' })
const filings = computed(() => data.value ?? [])
const filingContext = computed(() => {
  if (returnToFile.value.deadline < today.value) return 'Outstanding declaration'
  return returnToFile.value.period < month.value ? 'Pending declaration' : 'Next declaration'
})
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <DeclarationHero :context="filingContext" :period="returnToFile.period">
      <Button as-child size="lg">
        <NuxtLink :to="{ path: '/declaration-assistant', query: { month: returnToFile.period } }">
          <ClipboardCheck data-icon="inline-start" />Prepare declaration
        </NuxtLink>
      </Button>
      <NuxtLink to="/help/monthly-small-business-declaration">Filing guide</NuxtLink>
    </DeclarationHero>

    <h2 class="text-heading-md">Filed declarations</h2>
    <RetryPanel
      v-if="error"
      title="Could not load declarations"
      description="Try loading the submission history again."
      :pending="status === 'pending'"
      data-testid="declarations-error"
      @retry="refresh()"
    />

    <LoadingSection
      v-else-if="status === 'pending' && !data"
      section
      path="/declarations"
      label="Loading declarations…"
      data-testid="declarations-loading"
    />

    <EmptyState
      v-else-if="filings.length === 0"
      :icon="FileCheck2"
      title="No filed declarations yet"
      description="Declarations you mark as submitted will appear here."
      test-id="declarations-empty"
    />

    <div
      v-else
      class="overflow-hidden rounded-xl border border-border bg-card motion-safe:motion-enter"
      data-testid="declarations-table"
    >
      <Table class="responsive-table">
        <TableHeader>
          <TableRow>
            <TableHead>Period</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead class="w-[120px] text-right">Records</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <MotionRows>
            <TableRow
              v-for="filing in filings"
              :key="filing.period"
              v-row-change="filing.filedAt"
              data-testid="declaration-row"
            >
              <TableCell data-label="Period" class="font-medium">{{
                formatPeriod(filing.period)
              }}</TableCell>
              <TableCell data-label="Submitted" class="text-muted-foreground">{{
                formatDate(filing.filedAt)
              }}</TableCell>
              <TableCell data-label="Ledger" class="text-right">
                <Button as-child variant="ghost" size="sm">
                  <NuxtLink :to="{ path: '/ledger', query: { month: filing.period } }">
                    View records
                  </NuxtLink>
                </Button>
              </TableCell>
            </TableRow>
          </MotionRows>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
