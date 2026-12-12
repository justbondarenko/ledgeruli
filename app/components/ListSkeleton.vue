<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

const props = defineProps<{
  kind: 'clients' | 'invoices' | 'ledger' | 'declarations'
  hasEur?: boolean
}>()
const columns = {
  ledger: '180fr 140fr 130fr 160fr 200fr 100fr 70fr',
  clients: '3fr 2fr 3fr 1fr 40px',
  invoices: '2fr 3fr 2fr 2fr 2fr 1fr 40px',
  declarations: '3fr 3fr 120px',
}
const count = computed(() => columns[props.kind].split(' ').length)
</script>

<template>
  <div aria-hidden="true" class="flex min-w-0 flex-col gap-lg">
    <div v-if="kind === 'ledger'" class="metric-grid">
      <div v-for="i in hasEur ? 4 : 3" :key="i" class="metric">
        <div class="metric-top">
          <Skeleton class="size-[34px] rounded-full bg-border/70" />
        </div>
        <div class="metric-reading">
          <Skeleton class="h-4 w-20 max-w-full bg-border/70" />
          <Skeleton class="mt-1 h-8 w-24 max-w-full bg-border/70" />
        </div>
      </div>
    </div>
    <div class="hidden divide-y overflow-hidden rounded-xl border bg-card md:block">
      <div
        v-for="row in 6"
        :key="row"
        class="grid items-center gap-md px-base"
        :class="row === 1 ? 'h-12' : 'h-16'"
        :style="{ gridTemplateColumns: columns[kind] }"
      >
        <Skeleton
          v-for="column in count"
          :key="column"
          class="h-4"
          :class="column === count && kind !== 'declarations' ? 'size-7 rounded-full' : 'w-3/4'"
        />
      </div>
    </div>
    <div class="grid gap-base md:hidden">
      <div v-for="i in 3" :key="i" class="grid gap-md rounded-xl border bg-card p-base">
        <div class="flex items-center justify-between">
          <Skeleton class="h-5 w-2/5" /><Skeleton class="h-5 w-1/4" />
        </div>
        <div v-for="field in kind === 'ledger' ? 3 : 2" :key="field" class="flex justify-between">
          <Skeleton class="h-4 w-1/4" /><Skeleton class="h-4 w-1/3" />
        </div>
        <Skeleton v-if="kind === 'ledger'" class="h-9 w-full" />
      </div>
    </div>
  </div>
</template>
