<script setup lang="ts">
import { RotateCcw } from '@lucide/vue'
import { multiplyDecimals } from '#shared/utils/decimal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const amount = ref('1250')
const replay = ref(0)
const rate = '2.7045'
const converted = computed(() => {
  const value = String(amount.value).trim()
  return /^\d{1,8}(?:\.\d{0,2})?$/.test(value) ? multiplyDecimals(value, rate) : null
})
const tax = computed(() => converted.value && multiplyDecimals(converted.value, '0.01'))
</script>

<template>
  <section aria-labelledby="s-numbers" class="flex flex-col gap-base">
    <div class="flex flex-wrap items-center justify-between gap-sm">
      <h2 id="s-numbers" class="text-heading-md">Animated numbers</h2>
      <Button variant="outline" size="sm" @click="replay++">
        <RotateCcw data-icon="inline-start" /> Replay from zero
      </Button>
    </div>
    <p class="text-body-sm text-muted-foreground">
      Banners and summary figures roll from zero. Live calculations follow your input.
      <a href="#s-lists" class="underline underline-offset-4">Table and card rows</a> stay static.
    </p>
    <div class="grid items-center gap-lg rounded-xl border bg-card p-lg md:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-md">
        <div class="flex flex-col gap-sm">
          <Label for="ds-number-input">Sample income in USD</Label>
          <Input
            id="ds-number-input"
            v-model="amount"
            inputmode="decimal"
            autocomplete="off"
            :aria-invalid="!!amount && !converted"
            aria-describedby="ds-number-help"
            placeholder="0.00"
          />
        </div>
        <div class="flex flex-wrap gap-sm">
          <Button
            v-for="sample in ['9.99', '1250', '9999.99', '125000']"
            :key="sample"
            size="sm"
            :variant="amount === sample ? 'secondary' : 'outline'"
            :aria-pressed="amount === sample"
            @click="amount = sample"
          >
            <MoneyValue :amount="sample" currency="USD" />
          </Button>
        </div>
        <p id="ds-number-help" class="text-body-sm text-muted-foreground">
          <template v-if="amount && !converted">Use up to eight digits and two decimal places.</template>
          <template v-else>Sample rate · 1 USD = {{ rate }} GEL</template>
        </p>
      </div>
      <dl :key="replay" class="min-w-0">
        <div>
          <dt class="text-body-sm text-muted-foreground">Converted amount</dt>
          <dd class="my-sm text-3xl font-medium tracking-tight lg:text-4xl">
            <MoneyValue v-if="converted" motion="enter" :amount="converted" currency="GEL" compact />
            <template v-else>—</template>
          </dd>
        </div>
        <div class="flex flex-wrap items-baseline gap-sm">
          <dt class="text-body-sm text-muted-foreground">1% tax</dt>
          <dd class="font-medium">
            <MoneyValue v-if="tax" motion="enter" :amount="tax" currency="GEL" />
            <template v-else>—</template>
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>
