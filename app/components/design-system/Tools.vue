<script setup lang="ts">
import { ChevronDown, RotateCcw, SlidersHorizontal } from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const sections = ref<{ id: string; title: string }[]>([])
const timings = {
  menu: 'Menu and popover entry',
  'menu-exit': 'Menu and popover exit',
  control: 'Switches, tabs and hover',
  press: 'Button press',
  'panel-enter': 'Dialog and sheet entry',
  'panel-exit': 'Dialog and sheet exit',
  row: 'List movement',
  bento: 'Bento card fade',
  'bento-stagger': 'Delay between bento cards',
  page: 'Page entry',
  'page-exit': 'Page exit',
  shift: 'Sidebar and appearance',
  sidebar: 'Sidebar selection',
  'theme-icon': 'Theme icon drawing',
  chart: 'Chart series change',
  'chart-enter': 'Chart rise from baseline',
  enter: 'Fade in',
  exit: 'Fade out',
  'enter-up': 'Rise',
  attention: 'Attention',
  skeleton: 'Skeleton cycle',
  spinner: 'Rotating Lucide spinner',
  ring: 'Button ring',
  dots: 'Form dots',
  blocks: 'Data blocks',
  alert: 'Danger alert',
  confirm: 'Success check',
  'action-result': 'Button result drawing',
  'number-enter': 'Numbers from zero',
  'number-update': 'Live number updates',
  art: 'Banner artwork',
  mesh: 'Banner background',
}
type Timing = keyof typeof timings
const selected = ref<Timing>('menu')
const minDuration = computed(() => {
  if (selected.value === 'blocks' || selected.value === 'alert') return 600
  if (['ring', 'dots', 'confirm', 'action-result', 'theme-icon'].includes(selected.value)) return 300
  return 10
})
const maxDuration = computed(() => {
  if (selected.value === 'bento-stagger') return 200
  if (selected.value === 'mesh') return 24000
  return ['skeleton', 'spinner', 'ring', 'dots', 'blocks', 'alert', 'confirm', 'action-result', 'theme-icon'].includes(selected.value)
    ? 5000
    : 1000
})
const reduced = usePreferredReducedMotion()
const { copied, copy } = useCopy()
const property = (id: string) => `--motion-${id}-duration`
// Keep overrides across SPA navigation, including portalled content. A full reload clears them.
const changes = useState<Partial<Record<Timing, number>>>('motion-preview', () => ({}))
const defaults = useState<Partial<Record<Timing, number>>>('motion-defaults', () => ({}))
const css = computed(() =>
  Object.entries(changes.value)
    .map(([id, value]) => `${property(id)}: ${value}ms;`)
    .join('\n'),
)

onMounted(() => {
  sections.value = Array.from(
    document.querySelectorAll('.component-gallery h2[id^="s-"]'),
    (el) => ({ id: el.id, title: el.textContent ?? '' }),
  )
  const styles = getComputedStyle(document.documentElement)
  for (const id of Object.keys(timings) as Timing[]) {
    const time = styles.getPropertyValue(property(id)).trim()
    defaults.value[id] ??= Math.round(parseFloat(time) * (time.endsWith('ms') ? 1 : 1000))
  }
})

const duration = computed({
  get: () => changes.value[selected.value] ?? defaults.value[selected.value],
  set: (value: number) => {
    const id = selected.value
    if (value === defaults.value[id]) {
      document.documentElement.style.removeProperty(property(id))
      const { [id]: _previous, ...rest } = changes.value
      changes.value = rest
    } else {
      document.documentElement.style.setProperty(property(id), `${value}ms`)
      changes.value[id] = value
    }
  },
})

function reset() {
  for (const id of Object.keys(changes.value))
    document.documentElement.style.removeProperty(property(id))
  changes.value = {}
}
</script>

<template>
  <nav
    aria-label="Design system tools"
    class="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-sm border-b bg-background py-sm"
  >
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="outline">Components <ChevronDown data-icon="inline-end" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent class="min-w-60 max-h-[60dvh]">
        <DropdownMenuGroup>
          <DropdownMenuItem v-for="section in sections" :key="section.id" as-child>
            <a :href="`#${section.id}`">{{ section.title }}</a>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    <Popover>
      <PopoverTrigger as-child>
        <Button
          ><SlidersHorizontal data-icon="inline-start" />Timings<span v-if="css">
            ({{ Object.keys(changes).length }})</span
          ></Button
        >
      </PopoverTrigger>
      <PopoverContent
        align="end"
        class="flex max-h-[75dvh] w-[min(23rem,calc(100vw-2rem))] flex-col gap-base overflow-y-auto"
      >
        <div class="flex flex-col gap-sm">
          <Label for="ds-timing">Motion timing</Label>
          <NativeSelect id="ds-timing" v-model="selected" class="w-full">
            <NativeSelectOption v-for="(label, id) in timings" :key="id" :value="id">{{
              label
            }}</NativeSelectOption>
          </NativeSelect>
        </div>
        <div class="flex flex-col gap-sm">
          <Label for="ds-duration" class="justify-between"
            >Duration <span><AnimatedNumber :value="duration ?? 0" live /> ms</span></Label
          >
          <input
            id="ds-duration"
            v-model.number="duration"
            type="range"
            :min="minDuration"
            :max="maxDuration"
            step="10"
            :aria-valuetext="`${duration} milliseconds`"
            class="w-full accent-primary"
          />
        </div>
        <p class="text-body-sm text-muted-foreground">
          Changes apply across this tab until reload. Copy the changed values into main.css to keep
          them.
        </p>
        <p v-if="reduced === 'reduce'" class="text-body-sm">
          Reduced motion is active on this device.
        </p>
        <pre v-if="css" class="overflow-x-auto rounded-md bg-muted p-sm text-xs">{{ css }}</pre>
        <div class="flex flex-wrap gap-sm">
          <Button variant="outline" :disabled="!css" @click="reset"
            ><RotateCcw data-icon="inline-start" />Reset all</Button
          >
          <CopyButton
            label="Copy CSS"
            :copied="copied"
            :disabled="!css"
            @click="copy(css).catch(() => toast.error('Copy the values from the preview.'))"
          />
        </div>
      </PopoverContent>
    </Popover>
  </nav>
</template>
