<script setup lang="ts">
import type { Component } from 'vue'
import { Download, Send, Trash2, X } from '@lucide/vue'
import type { ResultAction } from '@/components/ActionResultIcon.vue'
import { Button } from '@/components/ui/button'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  label: string
  loading?: boolean
  pendingLabel?: string
  type?: 'button' | 'submit'
  icon?: Component
  iconOnly?: boolean
  disabled?: boolean
  action?: ResultAction
  /** Increment only on confirmed success. A rejected request also stops loading. */
  completed?: number
  downloadHref?: string
}>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const icons = { delete: Trash2, cancel: X, send: Send, download: Download }
const idleIcon = computed(() => props.icon ?? (props.action && icons[props.action]))
const showLoader = useDelayedLoading(() => !!props.loading)
const result = ref(0)
let sequence = 0

watch(
  () => props.completed,
  (count, previous) => {
    if (count && count > (previous ?? 0)) result.value = ++sequence
  },
)
watch(
  () => props.loading,
  (busy) => {
    if (busy) result.value = 0
  },
)

function activate(event: MouseEvent) {
  if (props.disabled || props.loading) {
    event.preventDefault()
    return
  }
  emit('click', event)
  // Dismissals and native download handoffs have no async completion event.
  if (
    !event.defaultPrevented &&
    props.completed == null &&
    (props.action === 'cancel' || props.action === 'download')
  ) {
    result.value = ++sequence
  }
}
</script>

<template>
  <span v-if="pendingLabel" role="status" class="sr-only">{{ showLoader ? pendingLabel : '' }}</span>
  <Button
    :as="downloadHref ? 'a' : 'button'"
    :type="downloadHref ? undefined : type ?? 'button'"
    :href="downloadHref && !disabled && !loading ? downloadHref : undefined"
    :download="downloadHref ? '' : undefined"
    :aria-label="label"
    v-bind="$attrs"
    :aria-busy="loading"
    :disabled="disabled || loading"
    @click="activate"
  >
    <ActionResultIcon
      v-if="result && action && !loading"
      :key="result"
      :action="action"
      class="action-result size-4"
      @animationend.self="result = 0"
    />
    <ActionIcon v-else-if="idleIcon" :icon="idleIcon" :loading="showLoader" />
    <ActionLabel
      v-if="!iconOnly"
      :label="label"
      :pending-label="pendingLabel ?? label"
      :loading="showLoader"
      :inline-ring="!idleIcon"
    />
  </Button>
</template>

<style scoped>
/* Hold the completed glyph before returning to the idle icon. */
.action-result {
  animation: settle var(--motion-control-duration) ease-out calc(var(--draw) + 360ms) both;
}
@media (prefers-reduced-motion: reduce) {
  .action-result {
    animation-delay: 800ms;
  }
}
@keyframes settle {
  to { opacity: .8; }
}
</style>
