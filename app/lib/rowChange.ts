import type { Directive } from 'vue'

export const vRowChange: Directive<HTMLElement, string> = {
  updated(el, { value, oldValue }) {
    if (value === oldValue || !el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const styles = getComputedStyle(el)
    el.animate(
      [{ backgroundColor: 'color-mix(in srgb, var(--cobalt) 12%, transparent)' }, { backgroundColor: styles.backgroundColor }],
      { duration: parseFloat(styles.getPropertyValue('--motion-shift-duration')) || 320, easing: 'ease-out' },
    )
  },
}
