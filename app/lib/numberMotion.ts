import { useCanAnimate, type Format } from '@number-flow/vue'
import { createSharedComposable } from '@vueuse/core'

// Share a single observer and motion preference listener across visible metrics.
export const useNumberMotion = createSharedComposable(() => {
  const supported = useCanAnimate()
  const pending = new WeakMap<Element, () => void>()
  const observer = typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          observer?.unobserve(entry.target)
          pending.get(entry.target)?.()
          pending.delete(entry.target)
        }
      })
  onScopeDispose(() => observer?.disconnect())

  function onVisible(element: Element, start: () => void) {
    if (!observer) return start()
    pending.set(element, start)
    observer.observe(element)
    return () => {
      pending.delete(element)
      observer.unobserve(element)
    }
  }

  const preview = useState<Record<string, number>>('motion-preview', () => ({}))
  const timing = (name: string) =>
    computed(() => {
      const duration =
        preview.value[name] ??
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--motion-${name}-duration`))
      return { duration, easing: 'cubic-bezier(0.2, 0.75, 0.2, 1)' }
    })

  return { supported, onVisible, entry: timing('number-enter'), update: timing('number-update') }
})

const formats = new Map<string, { format: Format; formatter: Intl.NumberFormat }>()

// Work from the exact printed digits, including trailing zeros and compact suffixes.
// Intl accepts decimal strings. Skip animation if it cannot reproduce the original text.
type NumberPart = { text: string; value?: `${number}`; format?: Format }

export function numberParts(text: string): NumberPart[] {
  return text.split(/(-?\d+(?:,\d{3})*(?:\.\d+)?)/g).map((part, index) => {
    if (index % 2 === 0) return { text: part }
    const digits = part.split('.')[1]?.length ?? 0
    if (digits > 20) return { text: part }
    const useGrouping = part.includes(',')
    const key = `${digits}-${useGrouping}`
    let options = formats.get(key)
    if (!options) {
      const format = { useGrouping, minimumFractionDigits: digits, maximumFractionDigits: digits }
      options = { format, formatter: new Intl.NumberFormat('en-US', format) }
      formats.set(key, options)
    }
    const value = part.replaceAll(',', '') as `${number}`
    if (options.formatter.format(value) !== part) return { text: part }
    return { text: part, value, format: options.format }
  })
}
