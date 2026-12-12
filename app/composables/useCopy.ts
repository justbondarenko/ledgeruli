import { onScopeDispose, ref } from 'vue'

/** Confirm immediately after the clipboard accepts the exact value. */
export function useCopy(resetAfterMs = 800) {
  const copied = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  onScopeDispose(() => clearTimeout(timer))

  async function copy(text: string, source: Window | null = window) {
    try {
      const clipboard = source?.navigator.clipboard
      if (!clipboard) throw new Error('Clipboard unavailable')
      await clipboard.writeText(text)
    } catch (error) {
      copied.value = false
      throw error
    }
    clearTimeout(timer)
    copied.value = true
    timer = setTimeout(() => {
      copied.value = false
    }, resetAfterMs)
  }

  return { copied, copy }
}
