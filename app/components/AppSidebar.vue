<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import AppearanceToggle from '@/components/AppearanceToggle.vue'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'

const route = useRoute()
const target = useState('pending-destination', () => '')
const { state, isMobile } = useSidebar()
const destinations = [...navLinks, ...footerItems]
const selection = computed(() =>
  destinations.find(link => isNavLinkActive(target.value || route.path, link))?.to,
)

const indicator = ref<HTMLElement>()
const reduced = usePreferredReducedMotion()
let travel: Animation | undefined

function placeSelection(animate = false) {
  const marker = indicator.value
  const rail = marker?.parentElement
  if (!marker || !rail) return
  const link = rail.querySelector<HTMLElement>('[data-sidebar="menu-button"][data-active="true"]')
  if (!link || !link.offsetHeight) {
    travel?.cancel()
    marker.hidden = true
    return
  }

  const bounds = rail.getBoundingClientRect()
  const row = link.getBoundingClientRect()
  const viewport = link.closest('[data-slot="sidebar-content"]')?.getBoundingClientRect()
  const canMove = animate && !marker.hidden && reduced.value !== 'reduce' &&
    typeof marker.animate === 'function'
  // Sample the rendered position before interrupting an earlier trip.
  const delta = canMove ? marker.getBoundingClientRect().top - row.top : 0
  travel?.cancel()
  marker.hidden = false
  marker.style.top = `${row.top - bounds.top}px`
  marker.style.left = `${row.left - bounds.left}px`
  marker.style.height = `${row.height}px`
  // Clip a scrolled row to the visible portion of the main links.
  marker.style.clipPath = viewport
    ? `inset(${viewport.top - row.top}px 0 ${row.bottom - viewport.bottom}px 0)`
    : 'none'

  if (!canMove || Math.abs(delta) < 0.5) return
  const duration = parseFloat(getComputedStyle(marker).getPropertyValue('--motion-sidebar-duration')) || 264
  travel = marker.animate(
    [{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }],
    { duration, easing: 'cubic-bezier(.4,0,.2,1)' },
  )
}

watch(selection, () => placeSelection(true), { flush: 'post' })
watch(reduced, () => placeSelection())

// The desktop rail is recreated when the layout crosses the mobile breakpoint.
watch(indicator, (marker, _, onCleanup) => {
  const rail = marker?.parentElement
  if (!rail) return
  const content = rail.querySelector('[data-slot="sidebar-content"]')
  const sync = () => placeSelection()
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync)
  observer?.observe(rail)
  if (content) observer?.observe(content)
  content?.addEventListener('scroll', sync, { passive: true })
  placeSelection()
  onCleanup(() => {
    observer?.disconnect()
    content?.removeEventListener('scroll', sync)
    travel?.cancel()
  })
}, { flush: 'post' })
</script>

<template>
  <Sidebar collapsible="icon" data-testid="app-sidebar" data-print-hide>
    <span v-if="!isMobile" ref="indicator" class="rail-selection" aria-hidden="true" hidden />
    <SidebarHeader>
      <NuxtLink :to="homeLink.to" class="brand" :aria-label="`Ledgeruli ${homeLink.label}`">
        <img src="/ledgeruli.svg" width="34" height="34" alt="" />
        <span>Ledgeruli</span>
      </NuxtLink>
    </SidebarHeader>
    <SidebarContent>
      <nav aria-label="Main">
        <SidebarMenu>
          <SidebarMenuItem v-for="link in navLinks" :key="link.to">
            <SidebarMenuButton
              as-child
              :is-active="selection === link.to"
              :tooltip="link.label"
            >
              <NuxtLink
                :to="link.to"
                :aria-label="link.label"
                :aria-current="isNavLinkActive(route.path, link) ? 'page' : undefined"
              >
                <component :is="link.icon" /><span>{{ link.label }}</span>
              </NuxtLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </nav>
    </SidebarContent>
    <SidebarFooter>
      <nav aria-label="Account">
        <SidebarMenu>
          <SidebarMenuItem v-for="link in footerItems" :key="link.to">
            <SidebarMenuButton
              as-child
              :is-active="selection === link.to"
              :tooltip="link.label"
            >
              <NuxtLink
                :to="link.to"
                :aria-label="link.label"
                :aria-current="isNavLinkActive(route.path, link) ? 'page' : undefined"
              >
                <component :is="link.icon" /><span>{{ link.label }}</span>
              </NuxtLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <AppearanceToggle :orientation="state === 'collapsed' ? 'vertical' : 'horizontal'" />
          </SidebarMenuItem>
        </SidebarMenu>
      </nav>
      <div class="rail-control">
        <SidebarTrigger data-testid="sidebar-trigger" aria-label="Toggle sidebar" />
      </div>
    </SidebarFooter>
  </Sidebar>
</template>

<style scoped>
.rail-selection {
  position: absolute;
  z-index: 1;
  right: 0;
  border-radius: var(--rail-radius) 0 0 var(--rail-radius);
  background-color: var(--background);
  pointer-events: none;
  /* The black rail preserves the page colour. Passing labels invert under the highlight. */
  mix-blend-mode: difference;
}
/* On the lighter dark-mode rail, keep the page colour intact beneath the labels. */
.dark .rail-selection {
  z-index: -1;
  mix-blend-mode: normal;
}
.rail-selection::before,
.rail-selection::after {
  content: '';
  position: absolute;
  right: 0;
  width: var(--rail-radius);
  height: var(--rail-radius);
  background-color: inherit;
  mask: radial-gradient(100% 100% at left var(--corner), transparent 96%, black 100%);
  transition: none;
}
.rail-selection::before {
  --corner: top;
  bottom: 100%;
}
.rail-selection::after {
  --corner: bottom;
  top: 100%;
}
</style>
