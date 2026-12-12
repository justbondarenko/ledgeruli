import type { TransitionProps } from 'vue'

export const pageMotion: TransitionProps = {
  name: 'workspace-page',
  onBeforeLeave(el) {
    el.setAttribute('inert', '')
  },
  onBeforeEnter(el) {
    el.removeAttribute('inert')
  },
  onLeaveCancelled(el) {
    el.removeAttribute('inert')
  },
}
