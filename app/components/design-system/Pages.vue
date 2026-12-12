<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { Button } from '@/components/ui/button'
import { pageMotion } from '@/lib/pageMotion'

const ledger = ref(true)
function switchPage() {
  ledger.value = !ledger.value
}
const { start, stop, isPending } = useTimeoutFn(switchPage, 1200, { immediate: false })
</script>

<template>
  <section aria-labelledby="s-pages" class="flex flex-col gap-base">
    <h2 id="s-pages" class="text-heading-md">Page transitions</h2>
    <div class="flex flex-wrap gap-sm">
      <Button @click="stop(); switchPage()">Switch page</Button>
      <Button variant="outline" @click="start()">Slow navigation</Button>
      <ActionButton variant="ghost" action="cancel" label="Cancel navigation" :disabled="!isPending" @click="stop()" />
    </div>
    <div class="relative overflow-hidden rounded-xl border bg-card p-lg">
      <RouteProgress :pending="isPending" />
      <div class="page-stack" :aria-busy="isPending">
        <Transition v-bind="pageMotion">
          <div :key="String(ledger)">
            <h3 class="text-heading-md">{{ ledger ? 'Ledger' : 'Invoices' }}</h3>
            <div class="mt-base divide-y">
              <div v-for="name in ['Website design', 'Brand guidelines']" :key="name" class="flex justify-between gap-sm py-md">
                <span>{{ name }}</span>
                <span class="text-muted-foreground">{{ ledger ? 'Recorded' : 'Draft' }}</span>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>
