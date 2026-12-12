<script setup lang="ts">
defineProps<{ emptyRates?: boolean; skeleton?: boolean }>()
</script>

<template>
  <BentoGrid :min-row-height="184" :skeleton="skeleton">
    <BentoGridCard :cols="2">
      <slot name="annual-limit" />
    </BentoGridCard>
    <BentoGridCard :cols="2">
      <slot name="vat-limit" />
    </BentoGridCard>
    <BentoGridCard :cols="4">
      <slot name="totals" />
    </BentoGridCard>
    <BentoGridCard :cols="4" :rows="2">
      <slot name="income" />
    </BentoGridCard>
    <BentoGridCard :cols="4" :rows="emptyRates ? 1 : 2">
      <slot name="rates" />
    </BentoGridCard>
  </BentoGrid>
</template>
