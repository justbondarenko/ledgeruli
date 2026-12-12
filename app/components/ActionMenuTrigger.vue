<script setup lang="ts">
import { Ellipsis } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  label: string
  pending: boolean
  pendingLabel: string
  expandedLabel?: boolean
}>()
const loading = useDelayedLoading(() => props.pending)
</script>

<template>
  <span role="status" class="sr-only">{{ loading ? pendingLabel : '' }}</span>
  <DropdownMenuTrigger as-child :disabled="pending">
    <Button
      v-bind="$attrs"
      type="button"
      :variant="expandedLabel ? 'outline' : 'ghost'"
      :size="expandedLabel ? 'lg' : 'icon'"
      :aria-label="label"
      :aria-busy="pending"
      @click.stop
    >
      <ActionIcon :icon="Ellipsis" :loading="loading" />
      <template v-if="expandedLabel">{{ label }}</template>
    </Button>
  </DropdownMenuTrigger>
</template>
