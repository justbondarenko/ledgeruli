<script setup lang="ts">
import { ArrowUpRight, Ellipsis } from '@lucide/vue'
import AppearanceToggle from '@/components/AppearanceToggle.vue'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

const route = useRoute()
const target = useState('pending-destination', () => '')
const primaryOrder = [homeLink.to, '/ledger', '/invoices', '/declarations']
const primaryLinks = primaryOrder.flatMap((to) => navLinks.filter((link) => link.to === to))
const moreLinks = [...navLinks.filter((link) => !primaryOrder.includes(link.to)), ...footerItems]
const moreActive = computed(() => moreLinks.some((link) => isNavLinkActive(route.path, link)))
</script>

<template>
  <nav class="bottom-nav" aria-label="Main" data-testid="bottom-nav" data-print-hide>
    <ul>
      <li v-for="link in primaryLinks" :key="link.to">
        <NuxtLink
          :to="link.to"
          :data-navigating="target === link.to"
          :aria-current="isNavLinkActive(route.path, link) ? 'page' : undefined"
        >
          <component :is="link.icon" /><span>{{ link.label }}</span>
        </NuxtLink>
      </li>
      <li>
        <Sheet>
          <SheetTrigger as-child>
            <button
              type="button"
              :aria-current="moreActive ? 'page' : undefined"
              data-testid="bottom-nav-more"
            >
              <Ellipsis /><span>More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" class="more-drawer">
            <SheetHeader>
              <SheetTitle>More</SheetTitle>
              <SheetDescription class="sr-only"
                >More pages and appearance settings</SheetDescription
              >
            </SheetHeader>
            <nav aria-label="More destinations">
              <SheetClose v-for="link in moreLinks" :key="link.to" as-child>
                <NuxtLink
                  :to="link.to"
                  :data-navigating="target === link.to"
                  :aria-current="isNavLinkActive(route.path, link) ? 'page' : undefined"
                >
                  <component :is="link.icon" /><span>{{ link.label }}</span
                  ><ArrowUpRight />
                </NuxtLink>
              </SheetClose>
            </nav>
            <SheetFooter>
              <div class="flex items-center justify-between">
                <span class="font-medium">Appearance</span>
                <AppearanceToggle />
              </div>
              <AppVersion class="self-end text-muted-foreground" />
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </li>
    </ul>
  </nav>
</template>
