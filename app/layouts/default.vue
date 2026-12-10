<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

const route = useRoute()
const section = computed(
  () =>
    [...navLinks, ...footerItems].find((link) => isNavLinkActive(route.path, link))?.label ??
    (route.path === '/debug' ? 'Debug' : 'Design system'),
)
</script>

<template>
  <SidebarProvider class="workspace">
    <a href="#workspace-content" class="skip-link">Skip to content</a>
    <AppSidebar />
    <SidebarInset class="min-w-0">
      <header class="workspace-bar" data-print-hide>
        <nav class="workspace-crumb" aria-label="Breadcrumb">
          <span v-if="route.path === homeLink.to" class="crumb-home" aria-current="page">
            <component :is="homeLink.icon" :size="16" aria-hidden="true" />{{ homeLink.label }}
          </span>
          <template v-else>
            <NuxtLink :to="homeLink.to" class="crumb-home">
              <component :is="homeLink.icon" :size="16" aria-hidden="true" />{{ homeLink.label }}
            </NuxtLink>
            <ChevronRight :size="13" aria-hidden="true" />
            <span aria-current="page">{{ section }}</span>
          </template>
        </nav>
        <NuxtLink
          :to="homeLink.to"
          class="brand mobile-brand"
          :aria-label="`Ledgeruli ${homeLink.label}`"
        >
          <img src="/ledgeruli.svg" alt="" width="28" height="28" />
          <span>Ledgeruli</span>
        </NuxtLink>
        <FilingCalendar />
      </header>
      <div id="workspace-content" class="workspace-content" tabindex="-1">
        <slot />
      </div>
    </SidebarInset>
    <AppBottomNav />
  </SidebarProvider>
</template>
