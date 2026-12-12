import { useEventListener } from '@vueuse/core'

export function useMenuMotion() {
  // Portalled options receive programmatic focus on hover. A click alone
  // cannot distinguish that from an arrow key moving focus under the cursor.
  const capture = { capture: true, passive: true }
  useEventListener(['pointerdown', 'pointermove'], () => {
    document.documentElement.toggleAttribute('data-menu-pointer', true)
  }, capture)
  useEventListener('keydown', () => {
    document.documentElement.removeAttribute('data-menu-pointer')
  }, capture)
  onScopeDispose(() => document.documentElement.removeAttribute('data-menu-pointer'))

  // Reka positions and scrolls the surface. Measure that placement once at each
  // end of the interaction, including portals and item-aligned selects.
  const anchors = new WeakMap<HTMLElement, HTMLElement>()
  function position(event: AnimationEvent) {
    const opening = event.animationName === 'menu-enter'
    if (!opening && event.animationName !== 'menu-exit') return
    const popup = event.target
    if (!(popup instanceof HTMLElement) || !popup.id) return
    const trigger = opening
      ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(popup.id)}"]`)
      : anchors.get(popup)
    if (!trigger?.isConnected || !trigger.offsetWidth) {
      popup.removeAttribute('data-morph')
      return
    }
    const surface = popup.getBoundingClientRect()
    const anchor = trigger.getBoundingClientRect()
    if (!surface.width || !surface.height || surface.bottom < 0 || surface.right < 0) return
    anchors.set(popup, trigger)
    const width = Math.min(anchor.width, surface.width)
    const height = Math.min(anchor.height, surface.height)
    // Keep the text at its final scale. Only the clipping window changes size.
    const left = Math.max(0, Math.min(surface.width - width, anchor.left - surface.left))
    const top = Math.max(0, Math.min(surface.height - height, anchor.top - surface.top))
    const radius = Math.min(height / 2, parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 8)
    const inset = [top, surface.width - width - left, surface.height - height - top, left]
    popup.style.setProperty('--anchor-inset', inset.map(n => Math.max(0, n) + 'px').join(' '))
    popup.style.setProperty('--anchor-radius', radius + 'px')
    popup.style.setProperty('--anchor-x', anchor.left + (anchor.width - width) / 2 - surface.left - left + 'px')
    popup.style.setProperty('--anchor-y', anchor.top + (anchor.height - height) / 2 - surface.top - top + 'px')
    popup.dataset.morph = 'true'
  }
  onMounted(() => document.addEventListener('animationstart', position, true))
  onScopeDispose(() => document.removeEventListener('animationstart', position, true))
}
