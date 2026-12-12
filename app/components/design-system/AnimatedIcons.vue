<script setup lang="ts">
import { RotateCcw } from '@lucide/vue'
import { useElementVisibility, usePreferredReducedMotion } from '@vueuse/core'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

const gallery = ref<HTMLElement>()
const visible = useElementVisibility(gallery)
const reduced = usePreferredReducedMotion()
const animate = ref(true)
const replay = ref(0)
const still = computed(() => !visible.value || !animate.value || reduced.value === 'reduce')

const icons = [
  {
    kind: 'button',
    name: 'svg-spinners:ring-resize',
    label: 'Button',
    use: 'Save, upload or submit',
  },
  {
    kind: 'form',
    name: 'svg-spinners:3-dots-bounce',
    label: 'Form',
    use: 'Look up an exchange rate',
  },
  {
    kind: 'data',
    name: 'svg-spinners:blocks-shuffle-3',
    label: 'Page or section',
    use: 'Wait for the first results',
  },
  {
    kind: 'danger',
    name: 'line-md:alert-loop',
    label: 'Destructive confirmation',
    use: 'Warn before a permanent deletion',
  },
  {
    kind: 'success',
    name: 'line-md:confirm-circle',
    label: 'Success',
    use: 'Confirm a completed action once',
  },
] as const
</script>

<template>
  <section ref="gallery" aria-labelledby="s-icons" class="flex flex-col gap-base">
    <div class="flex flex-wrap items-center justify-between gap-md">
      <h2 id="s-icons" class="text-heading-md">Animated icons</h2>
      <div class="flex items-center gap-md">
        <span v-if="reduced === 'reduce'" class="text-body-sm text-muted-foreground">
          Reduced motion is on
        </span>
        <template v-else>
          <Label for="ds-animate-icons">Animate</Label>
          <Switch id="ds-animate-icons" v-model="animate" />
          <Button size="sm" variant="outline" :disabled="!animate" @click="replay++">
            <RotateCcw data-icon="inline-start" /> Replay icons
          </Button>
        </template>
      </div>
    </div>
    <ul class="divide-y rounded-lg border px-base">
      <li
        v-for="icon in icons"
        :key="icon.kind"
        class="flex items-center gap-base py-base"
      >
        <span class="flex size-11 shrink-0 items-center justify-center rounded-md bg-muted">
          <StatusIcon
            :key="replay"
            :kind="icon.kind"
            :still="still"
            class="size-6"
            :class="{
              'text-destructive': icon.kind === 'danger',
              'text-success': icon.kind === 'success',
            }"
          />
        </span>
        <div class="flex min-w-0 flex-1 flex-col gap-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 class="font-medium">{{ icon.label }}</h3>
            <p class="text-body-sm text-muted-foreground">{{ icon.use }}</p>
          </div>
          <code class="text-muted-foreground text-xs [overflow-wrap:anywhere]">{{ icon.name }}</code>
        </div>
      </li>
    </ul>
    <p class="text-body-sm text-muted-foreground">
      Adjust each duration in Timings. Replay the icons to see the checkmark draw again.
      <a class="underline underline-offset-4" href="/status-icon-licenses.txt">Icon credits</a>
    </p>
  </section>
</template>
