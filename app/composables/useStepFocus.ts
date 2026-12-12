export function useStepFocus(stage: Ref<number>) {
  const heading = ref<HTMLElement>()
  watch(stage, () => {
    const target = heading.value
    if (!target || !target.isConnected) return
    target.focus({ preventScroll: true })
    const { top } = target.getBoundingClientRect()
    if (top < 96 || top > window.innerHeight * 0.6) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, { flush: 'post' })
  return heading
}
