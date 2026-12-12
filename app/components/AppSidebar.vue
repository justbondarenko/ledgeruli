<script setup lang="ts">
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
const { state } = useSidebar()
</script>

<template>
  <Sidebar collapsible="icon" data-testid="app-sidebar" data-print-hide>
    <SidebarHeader>
      <NuxtLink :to="homeLink.to" class="brand" :aria-label="`Ledgeruli ${homeLink.label}`">
        <img src="/ledgeruli.svg" width="34" height="34" alt="" />
        <span>Ledgeruli</span>
      </NuxtLink>
    </SidebarHeader>
    <SidebarContent>
      <nav aria-label="Main">
        <div class="rail-label">Main</div>
        <SidebarMenu>
          <SidebarMenuItem v-for="link in navLinks" :key="link.to">
            <SidebarMenuButton
              as-child
              :is-active="isNavLinkActive(route.path, link)"
              :tooltip="link.label"
            >
              <NuxtLink
                :to="link.to"
                :data-navigating="target === link.to"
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
        <div class="rail-label">Account</div>
        <SidebarMenu>
          <SidebarMenuItem v-for="link in footerItems" :key="link.to">
            <SidebarMenuButton
              as-child
              :is-active="isNavLinkActive(route.path, link)"
              :tooltip="link.label"
            >
              <NuxtLink
                :to="link.to"
                :data-navigating="target === link.to"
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
        <AppVersion v-if="state === 'expanded'" class="ml-auto self-center text-white/60" />
      </div>
    </SidebarFooter>
  </Sidebar>
</template>
