import type { WatchSource } from 'vue'

export const LOADER_DELAY_MS = 150

/** Delay only the visual indicator. Use the original pending state to guard actions. */
export function useDelayedLoading(pending: WatchSource<boolean>) {
  const visible = ref(false)
  watch(
    pending,
    (busy, _, onCleanup) => {
      visible.value = false
      if (!busy) return

      const timer = setTimeout(() => {
        visible.value = true
      }, LOADER_DELAY_MS)
      onCleanup(() => clearTimeout(timer))
    },
    { immediate: true },
  )
  return readonly(visible)
}
