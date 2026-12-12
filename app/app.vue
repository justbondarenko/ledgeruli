<script setup lang="ts">
import { Toaster } from '@/components/ui/sonner'

useMenuMotion()

const { state: appearance } = useAppearance()

useHead({
  titleTemplate: (title) => (title ? `${title} - Ledgeruli` : 'Ledgeruli'),
  meta: [{ name: 'theme-color', content: '#000000' }],
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/ledgeruli.svg' },
    {
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      href: '/fonts/inter-variable.woff2',
      crossorigin: 'anonymous',
    },
  ],
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster position="top-right" :theme="appearance" />
</template>
