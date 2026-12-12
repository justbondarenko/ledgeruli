import { h } from 'vue'
import { toast } from 'vue-sonner'
import ActionResultIcon from '@/components/ActionResultIcon.vue'
import StatusIcon from '@/components/StatusIcon.vue'

/** Call once after the operation succeeds. Sonner owns the live announcement. */
export function showSuccessToast(message: string, description?: string) {
  return toast.success(message, {
    description,
    icon: () => h(StatusIcon, { kind: 'success', class: 'size-5 text-success' }),
  })
}

/** Keep the confirmation visible when the originating row or dialog disappears. */
export function showDeleteToast(message: string) {
  return toast.success(message, {
    icon: () => h(ActionResultIcon, { action: 'delete', class: 'size-5 text-success' }),
  })
}
