<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

const props = defineProps<{ path: string; section?: boolean; hasEur?: boolean }>()
const kind = computed(() => {
  const path = props.path
  if (path === '/') return 'home'
  if (path === '/invoices/new' || path.endsWith('/edit')) return 'editor'
  if (path.startsWith('/invoices/')) return 'invoice'
  if (path.startsWith('/clients/')) return 'client'
  return path.slice(1)
})
</script>

<template>
  <div aria-hidden="true" class="flex min-w-0 flex-col gap-lg" data-print-hide>
    <div v-if="!section && kind !== 'home'" class="flex items-center justify-between gap-sm">
      <Skeleton class="h-10 w-2/5 max-w-64" />
      <Skeleton class="h-11 w-28 rounded-full" />
    </div>
    <Skeleton
      v-if="!section && ['home', 'declarations', 'declaration-assistant'].includes(kind)"
      class="w-full rounded-3xl"
      :class="kind === 'home' ? 'h-96 sm:h-80' : 'h-72 sm:h-56'"
    />
    <template v-if="kind === 'clients' || kind === 'invoices' || kind === 'ledger' || kind === 'declarations'">
      <Skeleton v-if="!section" class="h-10 w-full max-w-md" />
      <ListSkeleton :kind="kind" :has-eur="hasEur" />
    </template>
    <BentoGrid v-else-if="kind === 'home'" skeleton>
      <BentoGridCard v-for="i in 2" :key="i" :cols="2">
        <Skeleton class="h-40 rounded-2xl" />
      </BentoGridCard>
    </BentoGrid>
    <div v-else-if="kind === 'client'" class="grid gap-lg lg:grid-cols-[2fr_1fr]">
      <div class="grid gap-md">
        <Skeleton class="h-8 w-2/5" />
        <Skeleton v-for="i in 3" :key="i" class="h-16 w-full" />
      </div>
      <Skeleton class="h-60 rounded-2xl" />
    </div>
    <AnalyticsGrid v-else-if="kind === 'analytics'" skeleton>
      <template #annual-limit><Skeleton class="min-h-44 rounded-2xl" /></template>
      <template #vat-limit><Skeleton class="min-h-44 rounded-2xl" /></template>
      <template #totals>
        <div class="@container rounded-2xl border p-base">
          <Skeleton class="mb-3 h-6 w-32" />
          <div class="grid grid-cols-1 gap-3 @min-[320px]:grid-cols-2 @min-[640px]:grid-cols-4">
            <Skeleton v-for="i in 4" :key="i" class="h-32 rounded-xl" />
          </div>
        </div>
      </template>
      <template #income><Skeleton class="min-h-96 rounded-2xl" /></template>
      <template #rates><Skeleton class="min-h-96 rounded-2xl" /></template>
    </AnalyticsGrid>
    <template v-else-if="kind === 'declaration-assistant'">
      <Skeleton class="h-20 rounded-xl" />
      <div class="grid gap-base rounded-xl border p-base">
        <Skeleton v-for="i in 4" :key="i" class="h-9" />
      </div>
    </template>
    <div
      v-else-if="['invoice','editor','settings','telegram'].includes(kind)"
      class="grid items-start gap-lg"
      :class="{ 'lg:grid-cols-2': kind === 'editor' || kind === 'settings' }"
    >
      <div v-if="kind !== 'invoice'" class="grid gap-lg rounded-xl border p-lg">
        <div v-for="i in kind === 'telegram' ? 2 : 5" :key="i" class="grid gap-sm">
          <Skeleton class="h-4 w-32" /><Skeleton class="h-11" />
        </div>
        <Skeleton class="h-10 w-32 justify-self-end rounded-full" />
      </div>
      <Skeleton v-if="kind === 'settings'" class="h-72 rounded-xl" />
      <div
        v-if="kind === 'editor' || kind === 'invoice'"
        class="mx-auto aspect-[210/297] w-full max-w-[794px] rounded-lg border p-[7%]"
        :class="{ 'hidden lg:block': kind === 'editor' }"
      >
        <Skeleton class="h-10 w-1/3" />
        <Skeleton class="mt-10 h-24 w-1/2" />
        <Skeleton v-for="i in 4" :key="i" class="mt-6 h-6" />
      </div>
    </div>
    <div v-else class="grid min-h-56 place-items-center">
      <StatusIcon kind="data" class="size-8" />
    </div>
  </div>
</template>
