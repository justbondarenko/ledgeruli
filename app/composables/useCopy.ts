import { ref } from 'vue'

/** Copy to clipboard with a short-lived "copied" flag for button feedback. */
export function useCopy(resetAfterMs = 2000) {
  const copied = ref(false)

  async function copy(text: string) {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, resetAfterMs)
  }

  return { copied, copy }
}
