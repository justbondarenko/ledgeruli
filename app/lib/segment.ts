import type { Directive } from 'vue'

const observers = new WeakMap<HTMLElement, () => void>()

// Use the measured selection so the pill also fits unequal and wrapped labels.
export const vSegment: Directive<HTMLElement> = {
  mounted(group) {
    if (typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const current = group.querySelector<HTMLElement>(
        '[role="tab"][aria-selected="true"], [aria-pressed="true"], [data-state="on"], [role="radio"][aria-checked="true"]',
      )
      if (!current || !current.offsetWidth) {
        group.removeAttribute('data-segment')
        return
      }
      group.dataset.segment = 'true'
      group.style.setProperty('--choice-x', current.offsetLeft + 'px')
      group.style.setProperty('--choice-y', current.offsetTop + 'px')
      group.style.setProperty('--choice-width', current.offsetWidth + 'px')
      group.style.setProperty('--choice-height', current.offsetHeight + 'px')
    }
    const states = new MutationObserver(measure)
    states.observe(group, {
      attributes: true, subtree: true, childList: true,
      attributeFilter: ['aria-selected', 'aria-checked', 'aria-pressed', 'data-state'],
    })
    const size = new ResizeObserver(measure)
    size.observe(group)
    for (const item of group.children) size.observe(item)
    observers.set(group, () => {
      size.disconnect()
      states.disconnect()
    })
    measure()
  },
  unmounted(group) {
    observers.get(group)?.()
    observers.delete(group)
  },
}
