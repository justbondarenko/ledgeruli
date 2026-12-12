<script setup lang="ts">
defineProps<{ tag?: string }>()
const batch = inject<Ref<string>>('result-batch', ref(''))

function prepareLeave(node: Element) {
  const row = node as HTMLElement
  row.inert = true
  if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const height = row.getBoundingClientRect().height
  row.style.setProperty('--row-height', height + 'px')
  if (row.tagName === 'TR') {
    const widths = Array.from(row.children, (cell: Element) => cell.getBoundingClientRect().width)
    row.style.setProperty('--row-columns', widths.map((width) => width + 'px').join(' '))
  }
}
</script>

<template>
  <TransitionGroup :key="batch" :tag="tag" name="item" @before-leave="prepareLeave">
    <slot />
  </TransitionGroup>
</template>
