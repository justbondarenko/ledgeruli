<script setup lang="ts">
import { DialogTitle } from '@/components/ui/dialog'

defineProps<{ pending: boolean }>()
</script>

<template>
  <DialogTitle class="flex items-start gap-sm">
    <StatusIcon kind="danger" :still="pending" class="size-7 shrink-0 text-destructive" />
    <span><slot /></span>
  </DialogTitle>
</template>
