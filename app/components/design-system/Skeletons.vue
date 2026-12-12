<script setup lang="ts">
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

const path = ref('/ledger')
const eur = ref(false)
const examples = {
  '/ledger': 'Ledger', '/': 'Home', '/analytics': 'Analytics', '/declarations': 'Filed declarations',
  '/declaration-assistant': 'Verification', '/clients': 'Clients', '/clients/example': 'Client details',
  '/invoices': 'Invoices', '/invoices/example': 'Invoice', '/invoices/new': 'Invoice editor',
  '/settings': 'Settings', '/telegram': 'Telegram',
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-md">
    <NativeSelect v-model="path" aria-label="Skeleton layout">
      <NativeSelectOption v-for="(label, value) in examples" :key="value" :value="value">
        {{ label }}
      </NativeSelectOption>
    </NativeSelect>
    <template v-if="path === '/ledger'">
      <Switch id="ds-eur" v-model="eur" /><Label for="ds-eur">Include EUR</Label>
    </template>
  </div>
  <div class="max-h-[65dvh] overflow-auto rounded-xl border p-base">
    <PageSkeleton :key="path" :path="path" :has-eur="eur" class="motion-safe:motion-enter" />
  </div>
</template>
